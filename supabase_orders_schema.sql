-- ==============================================================================
-- 1. orders 테이블 생성
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  total_count INT NOT NULL DEFAULT 0,
  total_credits INT NOT NULL DEFAULT 0,
  total_price INT8 NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at);

-- ==============================================================================
-- 2. order_items 테이블 생성
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.courses(순번),
  이수구분 TEXT,
  이수영역 TEXT,
  교과목명 TEXT,
  담당교수 TEXT,
  학점 INT,
  시간표 TEXT,
  수강가격 INT8,
  CONSTRAINT order_items_order_course_unique UNIQUE (order_id, course_id)
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_course_id ON public.order_items(course_id);

-- ==============================================================================
-- 3. 명시적 권한 부여 (GRANT) - AGENTS.md 규칙 준수
-- ==============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO anon, authenticated;

-- ==============================================================================
-- 4. Row Level Security (RLS) 활성화 및 정책 구성 - AGENTS.md 규칙 준수
-- ==============================================================================
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- orders 정책
DROP POLICY IF EXISTS "Allow authenticated users to select own orders" ON public.orders;
CREATE POLICY "Allow authenticated users to select own orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow authenticated users to insert own orders" ON public.orders;
CREATE POLICY "Allow authenticated users to insert own orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow authenticated users to update own orders" ON public.orders;
CREATE POLICY "Allow authenticated users to update own orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- order_items 정책 (orders.user_id = auth.uid() 기준)
DROP POLICY IF EXISTS "Allow authenticated users to select own order items" ON public.order_items;
CREATE POLICY "Allow authenticated users to select own order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND orders.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Allow authenticated users to insert own order items" ON public.order_items;
CREATE POLICY "Allow authenticated users to insert own order items"
  ON public.order_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
        AND orders.user_id = auth.uid()
    )
  );
