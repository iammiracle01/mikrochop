/**
 * Typed wrappers for the `/user` namespace beyond core profile:
 * addresses, favorites, payment methods, notification preferences.
 *
 * The gateway endpoints all live under `/user` and use the access-token
 * interceptor configured in `./client.ts`.
 */

import type {
  Address,
  AddressListData,
  Favorite,
  FavoriteListData,
  FavoriteType,
  PaymentMethod,
  PaymentMethodListData,
  PaymentMethodType,
  NotificationPreference,
  NotificationTopicChannels,
} from '@mikrochop/shared';
import { api } from './client';

// ─── Addresses ────────────────────────────────────────────────────────────────

export interface CreateAddressPayload {
  label?:        string;
  street:        string;
  city:          string;
  state?:        string;
  country:       string;
  postalCode?:   string;
  latitude?:     number;
  longitude?:    number;
  instructions?: string;
  isDefault?:    boolean;
}

export type UpdateAddressPayload = Partial<CreateAddressPayload>;

export const addressApi = {
  list: () => api.get<AddressListData>('/user/addresses').then((r) => r.data),

  add: (payload: CreateAddressPayload) =>
    api
      .post<{ message: string; address: Address }>('/user/addresses', payload)
      .then((r) => r.data),

  update: (addressId: string, payload: UpdateAddressPayload) =>
    api
      .patch<{ message: string; address: Address }>(
        `/user/addresses/${addressId}`,
        payload,
      )
      .then((r) => r.data),

  remove: (addressId: string) =>
    api
      .delete<{ message: string }>(`/user/addresses/${addressId}`)
      .then((r) => r.data),
};

// ─── Favorites ────────────────────────────────────────────────────────────────

export interface AddFavoritePayload {
  type:          FavoriteType;
  tenantId?:     string;
  productId?:    string;
  snapshotName?: string;
  snapshotImage?: string;
}

export const favoriteApi = {
  list: (type?: FavoriteType) =>
    api
      .get<FavoriteListData>('/user/favorites', { params: type ? { type } : undefined })
      .then((r) => r.data),

  add: (payload: AddFavoritePayload) =>
    api
      .post<{ message: string; favorite: Favorite }>('/user/favorites', payload)
      .then((r) => r.data),

  remove: (favoriteId: string) =>
    api
      .delete<{ message: string }>(`/user/favorites/${favoriteId}`)
      .then((r) => r.data),

  /** Remove by the saved target instead of the favorite's own id — useful from
   *  the place / dish detail page where you only know the tenantId / productId. */
  removeByTarget: (target: { tenantId?: string; productId?: string }) =>
    api
      .delete<{ message: string }>('/user/favorites/by-target', { params: target })
      .then((r) => r.data),
};

// ─── Payment methods ──────────────────────────────────────────────────────────

export interface AddPaymentMethodPayload {
  provider:         string;
  providerId:       string;
  type:             PaymentMethodType;
  brand?:           string;
  last4?:           string;
  expMonth?:        number;
  expYear?:         number;
  walletLabel?:     string;
  bankName?:        string;
  bankAccountLast4?: string;
  holderName?:      string;
  nickname?:        string;
  isDefault?:       boolean;
}

export interface UpdatePaymentMethodPayload {
  nickname?:  string | null;
  isDefault?: boolean;
  isActive?:  boolean;
}

export const paymentMethodApi = {
  list: () =>
    api.get<PaymentMethodListData>('/user/payment-methods').then((r) => r.data),

  add: (payload: AddPaymentMethodPayload) =>
    api
      .post<{ message: string; paymentMethod: PaymentMethod }>(
        '/user/payment-methods',
        payload,
      )
      .then((r) => r.data),

  update: (paymentMethodId: string, payload: UpdatePaymentMethodPayload) =>
    api
      .patch<{ message: string; paymentMethod: PaymentMethod }>(
        `/user/payment-methods/${paymentMethodId}`,
        payload,
      )
      .then((r) => r.data),

  setDefault: (paymentMethodId: string) =>
    api
      .patch<{ message: string; paymentMethod: PaymentMethod }>(
        `/user/payment-methods/${paymentMethodId}/default`,
      )
      .then((r) => r.data),

  remove: (paymentMethodId: string) =>
    api
      .delete<{ message: string }>(`/user/payment-methods/${paymentMethodId}`)
      .then((r) => r.data),
};

// ─── Notification preferences ─────────────────────────────────────────────────

export interface UpdateNotifPrefPayload {
  topics?: Record<string, NotificationTopicChannels>;
  quietHoursEnabled?: boolean;
  quietHoursStart?:   string | null;
  quietHoursEnd?:     string | null;
  quietHoursTz?:      string | null;
}

export const notifPrefApi = {
  get: () =>
    api
      .get<NotificationPreference>('/user/notification-preferences')
      .then((r) => r.data),

  update: (payload: UpdateNotifPrefPayload) =>
    api
      .patch<{ message: string; preferences: NotificationPreference }>(
        '/user/notification-preferences',
        payload,
      )
      .then((r) => r.data),
};

// Re-exports for convenience
export type {
  Address,
  Favorite,
  FavoriteType,
  PaymentMethod,
  PaymentMethodType,
  NotificationPreference,
  NotificationTopicChannels,
};
