CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT,
  whatsapp TEXT UNIQUE NOT NULL,
  email TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  ativo BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS albuns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  nome TEXT DEFAULT 'Album Copa 2026',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS figurinhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID REFERENCES albuns(id) ON DELETE CASCADE,
  numero TEXT NOT NULL,
  pais TEXT NOT NULL,
  colada BOOLEAN DEFAULT false,
  repetidas INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(album_id, numero)
);

CREATE TABLE IF NOT EXISTS catalogo (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pais TEXT NOT NULL,
  codigo_pais TEXT NOT NULL,
  numero TEXT NOT NULL,
  nome_jogador TEXT,
  posicao TEXT,
  UNIQUE(numero)
);

CREATE TABLE IF NOT EXISTS sessoes_bot (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp TEXT NOT NULL UNIQUE,
  estado TEXT DEFAULT 'inicio',
  contexto JSONB DEFAULT '{}',
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_albuns_usuario_id ON albuns(usuario_id);
CREATE INDEX IF NOT EXISTS idx_figurinhas_album_id ON figurinhas(album_id);
CREATE INDEX IF NOT EXISTS idx_figurinhas_album_pais ON figurinhas(album_id, pais);
CREATE INDEX IF NOT EXISTS idx_catalogo_codigo_pais ON catalogo(codigo_pais);
CREATE INDEX IF NOT EXISTS idx_sessoes_bot_whatsapp ON sessoes_bot(whatsapp);
