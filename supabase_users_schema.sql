-- ==============================================================================
-- 1. public.users 테이블 생성
-- auth.users의 id(UUID)를 기본키이자 외래키로 참조
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  provider TEXT DEFAULT 'google',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 2. 명시적 권한 부여 (GRANT) - AGENTS.md 규칙 준수
-- anon과 authenticated 역할이 PostgREST API를 통해 테이블에 접근할 수 있도록 부여
-- ==============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.users TO anon, authenticated;

-- ==============================================================================
-- 3. Row Level Security (RLS) 활성화 및 정책 구성 - AGENTS.md 규칙 준수
-- ==============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 인증된 사용자는 자신의 프로필 및 기본 프로필을 읽을 수 있도록 허용
CREATE POLICY "Allow public read access to users"
  ON public.users
  FOR SELECT
  TO authenticated, anon
  USING (true);

-- 사용자가 자신의 프로필만 수정/삽입할 수 있도록 정책 설정
CREATE POLICY "Allow individual insert/update access"
  ON public.users
  FOR ALL
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ==============================================================================
-- 4. auth.users 에 새 사용자 생성 시 public.users에 자동 삽입(동기화)하는 트리거
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, avatar_url, provider)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    COALESCE(NEW.raw_app_meta_data->>'provider', 'google')
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    avatar_url = EXCLUDED.avatar_url,
    updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
