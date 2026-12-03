-- ==============================================================================
-- 1. orders 테이블 컬럼 추가 및 status 제약조건/기본값 수정
-- ==============================================================================

-- (1) 신규 컬럼 추가
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_key TEXT,
  ADD COLUMN IF NOT EXISTS order_name TEXT,
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- (2) 먼저 기존 CHECK 제약조건 제거!
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_status_check;

-- 기존 'paid' 상태 데이터를 'completed'로 업데이트
UPDATE public.orders
SET status = 'completed'
WHERE status = 'paid';

-- 신규 CHECK 제약조건 ('pending', 'completed', 'failed', 'cancelled') 추가
ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'completed', 'failed', 'cancelled'));

-- status 기본값을 'pending'으로 변경
ALTER TABLE public.orders
  ALTER COLUMN status SET DEFAULT 'pending';

-- ==============================================================================
-- 2. 명시적 권한 (GRANT) 재확인 - AGENTS.md 규칙 준수
-- ==============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated;

-- ==============================================================================
-- 3. RLS 정책 업데이트 - AGENTS.md 규칙 준수
-- ==============================================================================
-- 기존 update 정책 삭제
DROP POLICY IF EXISTS "Allow authenticated users to update own orders" ON public.orders;
DROP POLICY IF EXISTS "Users can update own orders" ON public.orders;

-- authenticated 사용자가 본인(auth.uid() = user_id) 주문 중 status가 'pending'인 주문에 대해 업데이트 허용
CREATE POLICY "Allow authenticated users to update own pending orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id);
