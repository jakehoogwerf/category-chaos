# Teacher password release checklist

Students still join with a game PIN and nickname. Teacher Tools and Host a Game use the same password gate. The browser retains the returned capability in React memory only; it expires after one hour, and can be revoked using Lock teacher access. Refreshing removes it from the UI. Existing hosted rooms continue to use their owner identity.

## Deployment (do not merge the frontend before the backend is ready)

1. Pass the build, disposable PostgreSQL teacher access test and browser regression.
2. Back up the live lobby function definition. Apply database/teacher_password_stage.sql to the intended Category Chaos project. This allows the new unlock flow while keeping older room creation working during deployment.
3. Configure a strong unique password hash in chaos_private.teacher_config. Do not commit the password, hash, or actual session token to GitHub. The project administrator can generate a bcrypt hash offline and insert it via the private SQL editor:
   ```sql
   insert into chaos_private.teacher_config(singleton,password_hash)
   values (true, '<REPLACE_WITH_OFFLINE_BCRYPT_HASH>')
   on conflict (singleton) do update
   set password_hash=excluded.password_hash, changed_at=clock_timestamp();
   ```
   Use a PostgreSQL-compatible bcrypt hash (cost 12 recommended), and keep the chosen password in a password manager. The placeholder must be replaced before running the statement. Password rotation invalidates existing capabilities.
4. Deploy the matching chaos-lobby edge function, verify correct and incorrect teacher login, confirm unauthorized create fails and PIN join works. Then publish the frontend, verify a real teacher login and room creation, and immediately apply database/teacher_password_activate.sql. The transitional dispatcher is NOT enforcement: old clients can still create rooms until the activation migration is applied. After activation, verify passwordless creation is denied, while student PIN joins continue to work.
5. Verify anonymous authentication and classroom network rate limits separately.

Once activated, the gate protects the server's new room creation endpoint and the teacher UI. Local saved packs and tournament records remain browser storage; this is not a separate cloud teacher account or encrypted storage. On shared computers, do not save the teacher password in the browser, and lock teacher access before handing the device to a student.
