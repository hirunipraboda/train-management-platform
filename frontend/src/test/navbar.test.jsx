import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Navbar from '../layouts/Navbar';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/authService';
import { AUTH_TOKEN_STORAGE_KEY } from '../services/api';

vi.mock('../services/authService', () => ({
  authService: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

describe('Navbar – Logged-Out vs Authenticated Navigation States', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('displays Sign In and Sign Up buttons when visitor is logged out', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getAllByRole('link', { name: /sign in/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /sign up/i }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /open account menu/i })).not.toBeInTheDocument();
  });

  it('displays user profile dropdown when authenticated and clears session on Sign Out', async () => {
    const user = userEvent.setup();
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'mock-passenger-jwt');
    authService.getCurrentUser.mockResolvedValueOnce({
      id: 'user-10',
      fullName: 'Dilshan Perera',
      email: 'dilshan@example.com',
      role: 'PASSENGER',
    });
    authService.logout.mockResolvedValueOnce({ success: true });

    render(
      <AuthProvider>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </AuthProvider>
    );

    const accountBtn = await screen.findByRole('button', { name: /open account menu/i });
    expect(accountBtn).toHaveTextContent('DP');
    expect(accountBtn).toHaveTextContent('Dilshan');

    await user.click(accountBtn);
    expect(screen.getByRole('menuitem', { name: /my bookings/i })).toBeInTheDocument();
    const signOutBtn = screen.getByRole('menuitem', { name: /sign out/i });

    await user.click(signOutBtn);

    await waitFor(() => {
      expect(authService.logout).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBeNull();
      expect(screen.getAllByRole('link', { name: /sign in/i }).length).toBeGreaterThan(0);
    });
  });
});
