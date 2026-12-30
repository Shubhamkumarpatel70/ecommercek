import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { WishlistContext } from './wishlistCtx';
import { useAuth } from '../hooks/useAuth';
import { wishlistService } from '../services/wishlistService';
import { getErrorMessage } from '../services/api';

const GUEST_WISHLIST_KEY = 'findwise_guest_wishlist';

const readGuestIds = () => {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

const writeGuestIds = (ids) => {
  try {
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore storage errors
  }
};

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [wishlistIds, setWishlistIds] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const wasAuthenticatedRef = useRef(false);

  const syncWishlist = useCallback(async () => {
    if (authLoading) return;

    if (isAuthenticated) {
      setIsLoading(true);
      try {
        const guestIds = readGuestIds();
        if (guestIds.length > 0) {
          const merged = await wishlistService.merge(guestIds);
          setWishlistIds(merged.data?.productIds || []);
          localStorage.removeItem(GUEST_WISHLIST_KEY);
          if (!wasAuthenticatedRef.current) {
            toast.success('Your saved wishlist items have been synced to your account.');
          }
        } else {
          const res = await wishlistService.get();
          setWishlistIds(res.data?.productIds || []);
        }
      } catch {
        setWishlistIds([]);
      } finally {
        setIsLoading(false);
      }
      wasAuthenticatedRef.current = true;
    } else {
      wasAuthenticatedRef.current = false;
      setWishlistIds(readGuestIds());
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    syncWishlist();
  }, [syncWishlist]);

  const isWishlisted = useCallback(
    (productId) => Boolean(productId && wishlistIds.includes(String(productId))),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      const productId = typeof product === 'string' ? product : product?._id;
      if (!productId) return;

      if (isAuthenticated) {
        try {
          const res = await wishlistService.toggle(productId);
          setWishlistIds(res.data?.productIds || []);
          toast.success(res.data?.added ? 'Added to wishlist' : 'Removed from wishlist');
        } catch (err) {
          toast.error(getErrorMessage(err));
        }
      } else {
        const current = readGuestIds();
        const exists = current.includes(productId);
        const next = exists ? current.filter((id) => id !== productId) : [productId, ...current];
        writeGuestIds(next);
        setWishlistIds(next);
        toast.success(exists ? 'Removed from wishlist' : 'Saved to wishlist (sign in to sync)');
      }
    },
    [isAuthenticated]
  );

  const value = useMemo(
    () => ({
      wishlistIds,
      wishlistCount: wishlistIds.length,
      isLoading,
      isWishlisted,
      toggleWishlist,
      refreshWishlist: syncWishlist,
    }),
    [wishlistIds, isLoading, isWishlisted, toggleWishlist, syncWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};
