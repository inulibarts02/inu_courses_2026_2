<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Supabase Database Rules (Table Creation & Access)

테이블을 생성하거나 데이터베이스 스키마 및 권한을 설정할 때는 반드시 다음 규칙을 준수해야 합니다:

1. **명시적 권한 부여 (GRANT)**:
   - `anon`과 `authenticated` 역할(Role)이 PostgREST API를 통해 테이블에 접근할 수 있도록 명시적인 `GRANT` SQL 문(`SELECT`, `INSERT`, `UPDATE`, `DELETE` 등)을 반드시 포함합니다.
   ```sql
   GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE <table_name> TO anon, authenticated;
   -- 또는 시퀀스가 있는 경우
   -- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
   ```

2. **RLS(Row Level Security) 활성화 및 정책(Policy) 구성**:
   - 테이블 생성 시 반드시 RLS를 활성화합니다:
     ```sql
     ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;
     ```
   - 기본적으로 인증된 유저(`authenticated`)만 읽고 쓸 수 있도록 Policy를 함께 작성합니다:
     ```sql
     -- 인증된 사용자에게 모든 작업(SELECT, INSERT, UPDATE, DELETE) 허용 예시
     CREATE POLICY "Allow authenticated users full access"
       ON <table_name>
       FOR ALL
       TO authenticated
       USING (auth.role() = 'authenticated')
       WITH CHECK (auth.role() = 'authenticated');
     ```
   - 개별 사용자 데이터 소유권 기반 정책이 필요한 경우 `auth.uid()`와 연결된 정책을 적용합니다.

