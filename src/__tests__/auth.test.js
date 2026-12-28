import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockSignIn = vi.hoisted(() => vi.fn());
const mockSignUp = vi.hoisted(() => vi.fn());
const mockSignOut = vi.hoisted(() => vi.fn());
const mockGetSession = vi.hoisted(() => vi.fn());
const mockOnAuthStateChange = vi.hoisted(() => vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })));

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: mockSignIn,
      signUp: mockSignUp,
      signOut: mockSignOut,
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
    },
    from: vi.fn(),
  },
}));

import { supabase } from '../lib/supabase';

describe('Authentication', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should sign in with valid credentials', async () => {
    mockSignIn.mockResolvedValue({ data: { user: { id: 'uid1', email: 'test@test.com' } }, error: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email: 'test@test.com', password: 'password123' });
    expect(error).toBeNull();
    expect(data.user.email).toBe('test@test.com');
    expect(mockSignIn).toHaveBeenCalledWith({ email: 'test@test.com', password: 'password123' });
  });

  it('should sign up new user', async () => {
    mockSignUp.mockResolvedValue({ data: { user: { id: 'uid2' } }, error: null });
    const { data, error } = await supabase.auth.signUp({ email: 'new@test.com', password: 'password123' });
    expect(error).toBeNull();
    expect(data.user.id).toBe('uid2');
  });

  it('should reject invalid login credentials', async () => {
    mockSignIn.mockResolvedValue({ data: null, error: { message: 'Invalid login credentials' } });
    const { error } = await supabase.auth.signInWithPassword({ email: 'bad@test.com', password: 'wrong' });
    expect(error.message).toBe('Invalid login credentials');
  });
});
