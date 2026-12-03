-- ==============================================================================
-- create_pending_order RPC 함수 정의
-- 토스페이먼츠 결제창 호출 전 'pending' 상태의 주문 및 스냅샷 order_items 생성
-- (장바구니는 실제 결제 승인이 완료되는 시점에 비우도록 유지)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.create_pending_order()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order_id UUID;
  v_order_no TEXT;
  v_order_name TEXT;
  v_total_count INT;
  v_total_credits INT;
  v_total_price INT8;
  v_date_str TEXT;
  v_seq INT;
  v_cart_count INT;
  v_first_course_title TEXT;
BEGIN
  -- 1. 로그인 유저 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 장바구니 품목 확인
  SELECT count(*) INTO v_cart_count
  FROM cart_items
  WHERE user_id = v_user_id;

  IF v_cart_count = 0 THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  -- 3. 장바구니 기준 총 과목수, 총 학점, 총 수강가격 계산
  SELECT
    count(*),
    COALESCE(SUM(c.학점), 0)::INT,
    COALESCE(SUM(c.수강가격), 0)::INT8
  INTO
    v_total_count,
    v_total_credits,
    v_total_price
  FROM cart_items ci
  JOIN courses c ON ci.course_id = c.순번
  WHERE ci.user_id = v_user_id;

  -- 수강가격 검증 (0원 이하 결제 방지)
  IF v_total_price <= 0 THEN
    RAISE EXCEPTION '결제 금액은 0원보다 커야 합니다.';
  END IF;

  -- 최대 학점 체크 (18학점)
  IF v_total_credits > 18 THEN
    RAISE EXCEPTION '최대 신청 학점(18학점)을 초과하였습니다. (현재 %학점)', v_total_credits;
  END IF;

  -- 4. 대표 교과목명 조회 (가장 최근 담긴 첫 번째 과목)
  SELECT c.교과목명 INTO v_first_course_title
  FROM cart_items ci
  JOIN courses c ON ci.course_id = c.순번
  WHERE ci.user_id = v_user_id
  ORDER BY ci.created_at DESC
  LIMIT 1;

  IF v_total_count = 1 THEN
    v_order_name := v_first_course_title;
  ELSE
    v_order_name := v_first_course_title || ' 외 ' || (v_total_count - 1)::text || '건';
  END IF;

  -- 5. 주문 번호 생성: INU-YYYYMMDD-0001
  v_date_str := to_char(now() AT TIME ZONE 'Asia/Seoul', 'YYYYMMDD');
  
  SELECT COALESCE(COUNT(*), 0) + 1 INTO v_seq
  FROM orders
  WHERE order_no LIKE 'INU-' || v_date_str || '-%';

  v_order_no := 'INU-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');

  WHILE EXISTS (SELECT 1 FROM orders WHERE order_no = v_order_no) LOOP
    v_seq := v_seq + 1;
    v_order_no := 'INU-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');
  END LOOP;

  -- 6. orders 테이블에 'pending' 상태로 행 삽입
  INSERT INTO orders (
    order_no,
    user_id,
    order_name,
    total_count,
    total_credits,
    total_price,
    status,
    created_at
  ) VALUES (
    v_order_no,
    v_user_id,
    v_order_name,
    v_total_count,
    v_total_credits,
    v_total_price,
    'pending',
    now()
  ) RETURNING id INTO v_order_id;

  -- 7. order_items 에 장바구니 품목들 스냅샷 복사
  INSERT INTO order_items (
    order_id,
    course_id,
    이수구분,
    이수영역,
    교과목명,
    담당교수,
    학점,
    시간표,
    수강가격
  )
  SELECT
    v_order_id,
    c.순번,
    c.이수구분,
    c.이수영역,
    c.교과목명,
    c.담당교수,
    c.학점,
    COALESCE(c."시간표(교시)", c."시간표(시간)", ''),
    COALESCE(c.수강가격, 0)
  FROM cart_items ci
  JOIN courses c ON ci.course_id = c.순번
  WHERE ci.user_id = v_user_id;

  -- 8. 성공 결과 반환
  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'order_name', v_order_name,
    'total_count', v_total_count,
    'total_credits', v_total_credits,
    'total_price', v_total_price
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_pending_order() TO anon, authenticated;
