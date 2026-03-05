import React, { useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { AuthContext, AuthContextType, UserData } from "./AuthContextTypes";

const toUserFriendlyAuthError = (error: unknown) => {
  const rawMessage =
    error instanceof Error ? error.message : "An unexpected error occurred";

  if (/failed to fetch|networkerror|network request failed/i.test(rawMessage)) {
    return "Network error while contacting Supabase. Check your internet/DNS, disable restrictive VPN/firewall rules, and verify VITE_SUPABASE_URL points to an existing Supabase project.";
  }

  return rawMessage;
};

// Utility function to get the correct app URL for redirects
const getAppUrl = () => {
  const configuredAppUrl = import.meta.env.VITE_APP_URL?.trim();
  if (!configuredAppUrl) {
    return window.location.origin;
  }

  try {
    const configuredUrl = new URL(configuredAppUrl);
    const currentHost = window.location.hostname;
    const configuredIsLocalhost = ["localhost", "127.0.0.1"].includes(
      configuredUrl.hostname,
    );
    const currentIsLocalhost = ["localhost", "127.0.0.1"].includes(currentHost);

    // Prevent production redirects to localhost when env is misconfigured.
    if (configuredIsLocalhost && !currentIsLocalhost) {
      return window.location.origin;
    }

    return configuredUrl.origin;
  } catch {
    return window.location.origin;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Helper function to fetch user role
  const fetchUserRole = async (user: User) => {
    try {
      // First try to get role from user metadata (for immediate access)
      const roleFromMetadata = user.user_metadata?.role;
      if (roleFromMetadata) {
        setUserRole(roleFromMetadata);
        return;
      }

      // Then try to get from profiles table (this will be the authoritative source)
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, full_name, phone_number, organization")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error && error.code !== "42P17") {
        // Ignore recursion errors for now
        console.error("Error fetching user role:", error);
        setUserRole("tourist"); // Default fallback
      } else if (profile?.role) {
        setUserRole(profile.role);
      } else {
        setUserRole("tourist"); // Default fallback
      }
    } catch (error) {
      console.error("Error in role fetch:", error);
      // Use role from metadata or default
      const roleFromMetadata = user.user_metadata?.role;
      setUserRole(roleFromMetadata || "tourist");
    }
  };

  useEffect(() => {
    let isMounted = true;
    let authTimeout: NodeJS.Timeout;

    // Set a timeout to prevent infinite loading
    const setLoadingTimeout = () => {
      authTimeout = setTimeout(() => {
        if (isMounted) {
          setLoading(false);
        }
      }, 5000); // 5 second timeout
    };

    // Set up auth state listener FIRST
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;

      if (authTimeout) {
        clearTimeout(authTimeout);
      }

      setSession(session);
      setUser(session?.user ?? null);

      // Fetch user role when user is authenticated
      if (session?.user) {
        await fetchUserRole(session.user);
      } else {
        setUserRole(null);
      }

      setLoading(false);
    });

    // THEN check for existing session
    supabase.auth
      .getSession()
      .then(async ({ data: { session }, error }) => {
        if (!isMounted) return;

        if (authTimeout) {
          clearTimeout(authTimeout);
        }

        if (error) {
          console.error("AuthProvider: Error getting session:", error);
          setLoading(false);
          return;
        }

        setSession(session);
        setUser(session?.user ?? null);

        // Fetch user role for existing session
        if (session?.user) {
          await fetchUserRole(session.user);
        }

        setLoading(false);
      })
      .catch((error) => {
        console.error("AuthProvider: Failed to get session:", error);
        if (isMounted) {
          setLoading(false);
        }
      });

    // Set timeout as fallback
    setLoadingTimeout();

    return () => {
      isMounted = false;
      if (authTimeout) {
        clearTimeout(authTimeout);
      }
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (
    email: string,
    password: string,
    userData?: UserData,
  ) => {
    try {
      // Use multiple redirect URLs to catch different scenarios
      const appUrl = getAppUrl();
      const redirectUrl = `${appUrl}/auth/verify`;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: userData,
        },
      });

      if (error) {
        console.error("SignUp - Supabase error:", error);
        toast({
          title: "Sign Up Error",
          description: toUserFriendlyAuthError(error),
          variant: "destructive",
        });
        return { error };
      }

      // For email confirmation flow, don't create profile immediately
      // Profile will be created after email verification
      if (data.user && !data.user.email_confirmed_at) {
        toast({
          title: "Sign Up Successful",
          description:
            "Please check your email to verify your account before signing in. If you don't receive an email within a few minutes, check your spam folder.",
          duration: 8000,
        });
      } else if (data.user && data.user.email_confirmed_at) {
        // If email is already confirmed (rare case), create profile immediately
        const profileData = {
          user_id: data.user.id,
          full_name: userData?.full_name || "",
          role: userData?.role || "tourist",
          phone_number: userData?.phone_number || "",
          organization: userData?.organization || "",
        };

        const { error: profileError } = await supabase
          .from("profiles")
          .insert([profileData]);

        if (profileError && profileError.code !== "23505") {
          // Ignore duplicate key errors
          console.error("Error creating profile:", profileError);
        }

        toast({
          title: "Account Created Successfully",
          description: "You can now sign in to your account.",
        });
      }

      return { error: null };
    } catch (error) {
      console.error("SignUp - Unexpected error:", error);
      const errorMessage = toUserFriendlyAuthError(error);
      toast({
        title: "Sign Up Error",
        description: errorMessage,
        variant: "destructive",
      });
      return {
        error: error instanceof Error ? error : new Error(errorMessage),
      };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        toast({
          title: "Sign In Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }

      // Check if email is verified
      if (data.user && !data.user.email_confirmed_at) {
        // Email not verified - sign out immediately and show verification message
        await supabase.auth.signOut();

        toast({
          title: "Email Verification Required",
          description:
            "Please verify your email address before signing in. Check your inbox for the verification link.",
          variant: "destructive",
        });

        return {
          error: new Error(
            "Email verification required. Please check your email and verify your account before signing in.",
          ),
        };
      }

      toast({
        title: "Welcome back!",
        description: "You have successfully signed in.",
      });

      return { error: null };
    } catch (error) {
      const errorMessage = toUserFriendlyAuthError(error);
      toast({
        title: "Sign In Error",
        description: errorMessage,
        variant: "destructive",
      });
      return {
        error: error instanceof Error ? error : new Error(errorMessage),
      };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast({
          title: "Sign Out Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      } else {
        toast({
          title: "Signed Out",
          description: "You have been successfully signed out.",
        });
        return { error: null };
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "An unexpected error occurred";
      toast({
        title: "Sign Out Error",
        description: errorMessage,
        variant: "destructive",
      });
      return {
        error: error instanceof Error ? error : new Error(errorMessage),
      };
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${getAppUrl()}/auth/reset-password`,
      });

      if (error) {
        toast({
          title: "Password Reset Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }

      toast({
        title: "Password Reset Email Sent",
        description: "Please check your email for password reset instructions.",
      });

      return { error: null };
    } catch (error) {
      const errorMessage = toUserFriendlyAuthError(error);
      toast({
        title: "Password Reset Error",
        description: errorMessage,
        variant: "destructive",
      });
      return {
        error: error instanceof Error ? error : new Error(errorMessage),
      };
    }
  };

  const resendVerification = async (email: string) => {
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email,
        options: {
          emailRedirectTo: `${getAppUrl()}/auth/verify`,
        },
      });

      if (error) {
        console.error("ResendVerification - Error:", error);
        toast({
          title: "Error Sending Verification Email",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }

      toast({
        title: "Verification Email Sent",
        description:
          "Please check your email for the verification link. If you don't receive it within a few minutes, check your spam folder.",
        duration: 8000,
      });

      return { error: null };
    } catch (error) {
      console.error("ResendVerification - Unexpected error:", error);
      const errorMessage = toUserFriendlyAuthError(error);
      toast({
        title: "Error Sending Verification Email",
        description: errorMessage,
        variant: "destructive",
      });
      return {
        error: error instanceof Error ? error : new Error(errorMessage),
      };
    }
  };

  const value = {
    user,
    session,
    userRole,
    loading,
    signUp,
    signIn,
    signOut,
    resetPassword,
    resendVerification,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
