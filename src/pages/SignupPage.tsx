import { useEffect, useState } from 'react';
import { clearGoogleSignup, readGoogleSignup } from '@/features/auth/googleCallback';
import { GoogleSignupForm } from '@/features/auth/components/GoogleSignupForm';
import { SignupForm } from '@/features/auth/components/SignupForm';
import { BackgroundGraphic } from '@/shared/ui/BackgroundGraphic';

export const SignupPage = () => {
  const [token] = useState(readGoogleSignup);
  useEffect(clearGoogleSignup, []);
  return (
    <>
      <BackgroundGraphic />
      {token === undefined ? <SignupForm /> : <GoogleSignupForm signupToken={token} />}
    </>
  );
};
