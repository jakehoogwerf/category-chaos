# Teacher access release

Hosting and joining are available without a password. Teacher Tools, custom category editing and saved packs require verified teacher access. The server enforces the built-in category allowlist on both start actions. Teacher capabilities expire after one hour, are stored only in memory, and can be locked manually. The password hash is already privately configured in the hosted project; never commit a real password or hash.

Deploy teacher_password_stage.sql, then student_hosting.sql and matching lobby/game edge functions. Do not apply the obsolete hosting-password activation. Test student hosting, student PIN joining, custom prompt rejection, teacher login and teacher custom prompts. Local teacher packs and tournaments are still browser storage, not encrypted cloud records. Refreshing locks teacher tools; unlock before hosting to use custom prompts. Existing rooms continue to use owner identity.
