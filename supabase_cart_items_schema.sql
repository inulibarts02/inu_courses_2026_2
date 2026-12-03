-- ==============================================================================
-- 1. cart_items 테이블 생성
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.courses(순번) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT cart_items_user_course_unique UNIQUE (user_id, course_id)
);

-- ==============================================================================
-- 2. 명시적 권한 부여 (GRANT) - AGENTS.md 규칙 준수
-- ==============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cart_items TO anon, authenticated;

-- ==============================================================================
-- 3. Row Level Security (RLS) 활성화 및 정책 구성 - AGENTS.md 규칙 준수
-- authenticated 사용자가 auth.uid() = user_id인 본인 행만 SELECT, INSERT, DELETE 가능
-- ==============================================================================
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated users to select own cart items" ON public.cart_items;
CREATE POLICY "Allow authenticated users to select own cart items"
  ON public.cart_items
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow authenticated users to insert own cart items" ON public.cart_items;
CREATE POLICY "Allow authenticated users to insert own cart items"
  ON public.cart_items
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow authenticated users to delete own cart items" ON public.cart_items;
CREATE POLICY "Allow authenticated users to delete own cart items"
  ON public.cart_items
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
