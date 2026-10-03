-- These tables previously stored a user ID without a foreign key. Add cascade
-- relationships so deleting an auth user also removes private chat and login
-- activity data. AI messages already cascade through ai_conversations.
ALTER TABLE public.ai_conversations
  ADD CONSTRAINT ai_conversations_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.login_activity
  ADD CONSTRAINT login_activity_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
