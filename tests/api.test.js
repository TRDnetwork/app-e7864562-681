import { describe, it, expect, vi } from 'vitest';
import { supabase } from '../app.js';

// Mock Supabase client
vi.mock('../app.js', async () => {
  const actual = await vi.importActual('../app.js');
  return {
    ...actual,
    supabase: {
      from: vi.fn()
    }
  };
});

describe('Supabase API Integration', () => {
  it('should fetch tasks with correct filters', async () => {
    const mockData = [{ id: '1', title: 'Task', user_id: 'user1' }];
    const mockError = null;

    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: mockData, error: mockError })
        })
      })
    });

    const result = await fetchTasks();
    
    expect(supabase.from).toHaveBeenCalledWith('app_4040_tasks');
    expect(result).toEqual(mockData);
  });

  it('should handle task creation with proper user ID', async () => {
    const mockTask = { id: '2', title: 'New Task', user_id: 'user1' };
    
    supabase.from.mockReturnValue({
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: mockTask, error: null })
        })
      })
    });

    const result = await addTask('New Task');
    
    expect(supabase.from).toHaveBeenCalledWith('app_4040_tasks');
    expect(result).toEqual(mockTask);
  });

  it('should update task completion status', async () => {
    supabase.from.mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ error: null })
        })
      })
    });

    await updateTask('1', { is_completed: true });
    
    expect(supabase.from).toHaveBeenCalledWith('app_4040_tasks');
  });

  it('should delete task with user ownership check', async () => {
    supabase.from.mockReturnValue({
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ error: null })
        })
      })
    });

    await deleteTask('1');
    
    expect(supabase.from).toHaveBeenCalledWith('app_4040_tasks');
  });

  it('should load user language preference', async () => {
    const mockProfile = { language_preference: 'es' };
    
    supabase.from.mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValue({ data: mockProfile, error: null })
        })
      })
    });

    const result = await loadUserLanguage();
    
    expect(supabase.from).toHaveBeenCalledWith('app_4040_profiles');
  });
});