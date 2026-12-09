import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MyBookingsPage from '../pages/MyBookingsPage';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/authService';
import { bookingService } from '../services/bookingService';
import { AUTH_TOKEN_STORAGE_KEY } from '../services/api';

vi.mock('../services/authService', () => ({
  authService: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../services/bookingService', () => ({
  bookingService: {
    getBookingsPaginated: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

const MOCK_BOOKING = {
  _id: 'bk-101',
  bookingReference: 'TT-2026-880101',
  bookingStatus: 'CONFIRMED',
  paymentStatus: 'PAID',
  travelDate: '2027-01-15',
  departureTime: '05:55',
  arrivalTime: '15:57',
  trainClass: 'SECOND',
  passengers: 2,
  totalAmount: 2400,
  currency: 'LKR',
  train: { trainNumber: '1005', trainName: 'Podi Menike' },
  originStation: { name: 'Colombo Fort', code: 'FOT' },
  destinationStation: { name: 'Badulla', code: 'BAD' },
  passengerDetails: [{ name: 'Nimal Silva', email: 'nimal@example.com', phone: '0771234567' }],
};

describe('MyBookingsPage – Loading, Empty, Error & Pagination States', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'mock-passenger-jwt');
    authService.getCurrentUser.mockResolvedValue({
      id: 'user-1',
      fullName: 'Nimal Silva',
      email: 'nimal@example.com',
      role: 'PASSENGER',
    });
  });

  it('renders empty state when passenger has zero bookings', async () => {
    bookingService.getBookingsPaginated.mockResolvedValueOnce({
      items: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <MyBookingsPage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/no bookings yet\./i)).toBeInTheDocument();
  });

  it('renders error banner when fetching bookings fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    bookingService.getBookingsPaginated.mockRejectedValueOnce(new Error('Network error'));

    render(
      <AuthProvider>
        <MemoryRouter>
          <MyBookingsPage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/unable to load your bookings right now/i)).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  it('renders paginated bookings and navigates to next page cleanly', async () => {
    const user = userEvent.setup();
    bookingService.getBookingsPaginated
      .mockResolvedValueOnce({
        items: [MOCK_BOOKING],
        pagination: { page: 1, limit: 10, total: 12, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        items: [{ ...MOCK_BOOKING, _id: 'bk-102', bookingReference: 'TT-2026-880102' }],
        pagination: { page: 2, limit: 10, total: 12, totalPages: 2 },
      });

    render(
      <AuthProvider>
        <MemoryRouter>
          <MyBookingsPage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect((await screen.findAllByText(/TT-2026-880101/)).length).toBeGreaterThan(0);
    expect(screen.getByText((content, el) => el?.tagName === 'SPAN' && /page 1 of 2/i.test(el.textContent || ''))).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next/i }));

    await waitFor(() => {
      expect(bookingService.getBookingsPaginated).toHaveBeenLastCalledWith({
        page: 2,
        limit: 10,
      });
      expect(screen.getAllByText(/TT-2026-880102/).length).toBeGreaterThan(0);
    });
  });
});
