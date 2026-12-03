-- ==============================================================================
-- create_order RPC 함수 정의
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.create_order()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER -- auth.uid() 컨텍스트 사용 및 cart_items -> orders/order_items 트랜잭션 보장
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order_id UUID;
  v_order_no TEXT;
  v_total_count INT;
  v_total_credits INT;
  v_total_price INT8;
  v_date_str TEXT;
  v_seq INT;
  v_cart_count INT;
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

  -- 최대 학점 체크 (18학점)
  IF v_total_credits > 18 THEN
    RAISE EXCEPTION '최대 신청 학점(18학점)을 초과하였습니다. (현재 %학점)', v_total_credits;
  END IF;

  -- 4. 주문 번호 생성: INU-YYYYMMDD-0001
  v_date_str := to_char(now() AT TIME ZONE 'Asia/Seoul', 'YYYYMMDD');
  
  -- 오늘 날짜의 주문 개수를 기반으로 시퀀스 번호 결정
  SELECT COALESCE(COUNT(*), 0) + 1 INTO v_seq
  FROM orders
  WHERE order_no LIKE 'INU-' || v_date_str || '-%';

  v_order_no := 'INU-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');

  -- 혹시 중복된 경우 반복 처리
  WHILE EXISTS (SELECT 1 FROM orders WHERE order_no = v_order_no) LOOP
    v_seq := v_seq + 1;
    v_order_no := 'INU-' || v_date_str || '-' || lpad(v_seq::text, 4, '0');
  END LOOP;

  -- 5. orders 테이블에 행 삽입
  INSERT INTO orders (
    order_no,
    user_id,
    total_count,
    total_credits,
    total_price,
    status,
    created_at
  ) VALUES (
    v_order_no,
    v_user_id,
    v_total_count,
    v_total_credits,
    v_total_price,
    'paid',
    now()
  ) RETURNING id INTO v_order_id;

  -- 6. order_items 에 장바구니 품목들 스냅샷 복사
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

  -- 7. 장바구니 비우기
  DELETE FROM cart_items
  WHERE user_id = v_user_id;

  -- 8. 성공 결과 반환
  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'total_count', v_total_count,
    'total_credits', v_total_credits,
    'total_price', v_total_price
  );
END;
$$;

-- GRANT 실행 권한 부여
GRANT EXECUTE ON FUNCTION public.create_order() TO anon, authenticated;
