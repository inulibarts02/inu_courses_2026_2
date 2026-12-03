-- ==============================================================================
-- cancel_order RPC 함수 정의
-- 본인 주문만 취소 가능, 이미 취소된 주문은 취소 불가 (에러 발생)
-- status = 'cancelled', cancelled_at = now()
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id UUID)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order RECORD;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  SELECT * INTO v_order
  FROM orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '존재하지 않는 주문입니다.';
  END IF;

  IF v_order.user_id != v_user_id THEN
    RAISE EXCEPTION '본인의 주문만 취소할 수 있습니다.';
  END IF;

  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION '이미 취소된 주문입니다.';
  END IF;

  UPDATE orders
  SET
    status = 'cancelled',
    cancelled_at = now()
  WHERE id = p_order_id AND user_id = v_user_id;

  RETURN jsonb_build_object(
    'order_id', p_order_id,
    'status', 'cancelled',
    'cancelled_at', now()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.cancel_order(UUID) TO anon, authenticated;
