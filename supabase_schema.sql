-- Profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  avatar_url TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Families table
CREATE TABLE families (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES profiles(id)
);

-- Family Members table
CREATE TABLE family_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(family_id, profile_id)
);

-- Messages table
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Schedules table
CREATE TABLE schedules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  start_at TIMESTAMP WITH TIME ZONE NOT NULL,
  end_at TIMESTAMP WITH TIME ZONE,
  is_all_day BOOLEAN DEFAULT FALSE,
  notify BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Todos table
CREATE TABLE todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  due_date TIMESTAMP WITH TIME ZONE,
  notify BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies

-- Profiles: Anyone can see profiles, users can only manage their own
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can manage their own profile" ON profiles FOR ALL USING (auth.uid() = id);

-- Families: Members can see their families, anyone can insert (to create)
ALTER TABLE families ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Family members can view their families" ON families FOR SELECT 
  USING (EXISTS (SELECT 1 FROM family_members WHERE family_id = families.id AND profile_id = auth.uid()));
CREATE POLICY "Anyone can create a family" ON families FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Family Members: Members can see their family members, anyone can join (insert)
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view family structure" ON family_members FOR SELECT 
  USING (EXISTS (SELECT 1 FROM family_members fm WHERE fm.family_id = family_members.family_id AND fm.profile_id = auth.uid()));
CREATE POLICY "Anyone can join a family" ON family_members FOR INSERT WITH CHECK (auth.uid() = profile_id);

-- Messages: Family members can read/write messages
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view messages" ON messages FOR SELECT 
  USING (EXISTS (SELECT 1 FROM family_members WHERE family_id = messages.family_id AND profile_id = auth.uid()));
CREATE POLICY "Members can send messages" ON messages FOR INSERT 
  WITH CHECK (EXISTS (SELECT 1 FROM family_members WHERE family_id = messages.family_id AND profile_id = auth.uid()) AND auth.uid() = sender_id);

-- Schedules: Family members can manage schedules
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view schedules" ON schedules FOR SELECT 
  USING (EXISTS (SELECT 1 FROM family_members WHERE family_id = schedules.family_id AND profile_id = auth.uid()));
CREATE POLICY "Members can manage schedules" ON schedules FOR ALL 
  USING (EXISTS (SELECT 1 FROM family_members WHERE family_id = schedules.family_id AND profile_id = auth.uid()));

-- Todos: Family members can manage todos
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view todos" ON todos FOR SELECT 
  USING (EXISTS (SELECT 1 FROM family_members WHERE family_id = todos.family_id AND profile_id = auth.uid()));
CREATE POLICY "Members can manage todos" ON todos FOR ALL 
  USING (EXISTS (SELECT 1 FROM family_members WHERE family_id = todos.family_id AND profile_id = auth.uid()));
