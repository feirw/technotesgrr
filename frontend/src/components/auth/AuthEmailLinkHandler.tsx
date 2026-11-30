import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  decideAuthLinkPath,
  hasPendingRecoveryRequest,
  readEmailLink,
} from '@/lib/auth/authService';

/**
 * Το Supabase, αν το redirect δεν είναι στη λίστα, αφήνει τον χρήστη στην αρχική
 * με το token στο query ή στο hash. Εδώ τον πάμε στη σελίδα που ολοκληρώνει το link.
 */
const AuthEmailLinkHandler: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const target = decideAuthLinkPath(
      location.pathname,
      readEmailLink(),
      hasPendingRecoveryRequest()
    );
    if (!target) return;
    navigate({ pathname: target, search: location.search, hash: location.hash }, { replace: true });
  }, [location.hash, location.pathname, location.search, navigate]);

  return null;
};

export default AuthEmailLinkHandler;
