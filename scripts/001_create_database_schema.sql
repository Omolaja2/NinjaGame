-- Create users table for extended user profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT,
  high_score INTEGER DEFAULT 0,
  best_wpm INTEGER DEFAULT 0,
  best_streak INTEGER DEFAULT 0,
  total_games INTEGER DEFAULT 0,
  total_score INTEGER DEFAULT 0,
  total_words_typed INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create game rooms table for multiplayer sessions
CREATE TABLE IF NOT EXISTS public.game_rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  host_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'programming',
  difficulty TEXT NOT NULL DEFAULT 'easy',
  max_players INTEGER DEFAULT 15,
  current_players INTEGER DEFAULT 0,
  status TEXT DEFAULT 'waiting', -- waiting, playing, finished
  is_tournament BOOLEAN DEFAULT false,
  tournament_round INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE
);

-- Create room participants table
CREATE TABLE IF NOT EXISTS public.room_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_eliminated BOOLEAN DEFAULT false,
  elimination_round INTEGER,
  UNIQUE(room_id, user_id)
);

-- Create game sessions table for individual game instances
CREATE TABLE IF NOT EXISTS public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  score INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  words_per_minute INTEGER DEFAULT 0,
  words_typed INTEGER DEFAULT 0,
  best_streak INTEGER DEFAULT 0,
  lives_remaining INTEGER DEFAULT 5,
  is_finished BOOLEAN DEFAULT false,
  finished_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create tournament rounds table
CREATE TABLE IF NOT EXISTS public.tournament_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL,
  participants_count INTEGER NOT NULL,
  eliminated_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'waiting', -- waiting, playing, finished
  started_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create real-time leaderboard table
CREATE TABLE IF NOT EXISTS public.round_leaderboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES public.game_rooms(id) ON DELETE CASCADE,
  round_id UUID REFERENCES public.tournament_rounds(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  words_per_minute INTEGER NOT NULL,
  words_typed INTEGER NOT NULL,
  best_streak INTEGER NOT NULL,
  rank INTEGER,
  is_eliminated BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.round_leaderboards ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Create RLS policies for game rooms
CREATE POLICY "Anyone can view game rooms" ON public.game_rooms FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create rooms" ON public.game_rooms FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Room hosts can update their rooms" ON public.game_rooms FOR UPDATE USING (auth.uid() = host_id);
CREATE POLICY "Room hosts can delete their rooms" ON public.game_rooms FOR DELETE USING (auth.uid() = host_id);

-- Create RLS policies for room participants
CREATE POLICY "Anyone can view room participants" ON public.room_participants FOR SELECT USING (true);
CREATE POLICY "Authenticated users can join rooms" ON public.room_participants FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can leave rooms they joined" ON public.room_participants FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for game sessions
CREATE POLICY "Anyone can view game sessions" ON public.game_sessions FOR SELECT USING (true);
CREATE POLICY "Users can create their own game sessions" ON public.game_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own game sessions" ON public.game_sessions FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for tournament rounds
CREATE POLICY "Anyone can view tournament rounds" ON public.tournament_rounds FOR SELECT USING (true);
CREATE POLICY "Room hosts can manage tournament rounds" ON public.tournament_rounds FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.game_rooms 
    WHERE id = room_id AND host_id = auth.uid()
  )
);

-- Create RLS policies for round leaderboards
CREATE POLICY "Anyone can view round leaderboards" ON public.round_leaderboards FOR SELECT USING (true);
CREATE POLICY "Users can create their own leaderboard entries" ON public.round_leaderboards FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own leaderboard entries" ON public.round_leaderboards FOR UPDATE USING (auth.uid() = user_id);
