import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import { LanguageProvider } from "@/lib/i18n";
import { Layout } from "@/components/layout";
import { queryClient } from "@/lib/queryClient";

import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Accounts from "@/pages/accounts";
import Transactions from "@/pages/transactions";
import Investments from "@/pages/investments";
import Zakat from "@/pages/zakat";
import Products from "@/pages/products";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(186, 64%, 20%)",
    colorForeground: "hsl(186, 64%, 15%)",
    colorMutedForeground: "hsl(186, 20%, 40%)",
    colorDanger: "hsl(0, 84%, 60%)",
    colorBackground: "hsl(40, 50%, 98%)",
    colorInput: "hsl(40, 20%, 80%)",
    colorInputForeground: "hsl(186, 64%, 15%)",
    colorNeutral: "hsl(40, 20%, 85%)",
    fontFamily: "'Cairo', 'Outfit', sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[hsl(40,50%,98%)] rounded-2xl w-[440px] max-w-full overflow-hidden shadow-lg",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[hsl(186,64%,15%)] font-semibold",
    headerSubtitle: "text-[hsl(186,20%,40%)]",
    socialButtonsBlockButtonText: "text-[hsl(186,64%,15%)]",
    formFieldLabel: "text-[hsl(186,64%,15%)]",
    footerActionLink: "text-[hsl(186,64%,20%)] hover:text-[hsl(186,64%,15%)]",
    footerActionText: "text-[hsl(186,20%,40%)]",
    dividerText: "text-[hsl(186,20%,40%)]",
    identityPreviewEditButton: "text-[hsl(186,64%,20%)]",
    formFieldSuccessText: "text-[hsl(160,40%,45%)]",
    alertText: "text-[hsl(186,64%,15%)]",
    logoBox: "flex justify-center",
    logoImage: "h-12 w-12",
    socialButtonsBlockButton: "border border-[hsl(40,20%,85%)] bg-white hover:bg-[hsl(40,50%,96%)]",
    formButtonPrimary: "bg-[hsl(186,64%,20%)] hover:bg-[hsl(186,64%,15%)] text-[hsl(40,50%,98%)]",
    formFieldInput: "border-[hsl(40,20%,80%)] bg-white text-[hsl(186,64%,15%)]",
    footerAction: "bg-transparent",
    dividerLine: "bg-[hsl(40,20%,85%)]",
    alert: "border-[hsl(40,20%,85%)]",
    otpCodeFieldInput: "border-[hsl(40,20%,80%)] text-[hsl(186,64%,15%)]",
    formFieldRow: "gap-2",
    main: "gap-4",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
        appearance={clerkAppearance}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
        appearance={clerkAppearance}
      />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function AppRoutes() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/accounts" component={Accounts} />
        <Route path="/transactions" component={Transactions} />
        <Route path="/investments" component={Investments} />
        <Route path="/zakat" component={Zakat} />
        <Route path="/products" component={Products} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <AppRoutes />
      </Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: {
          start: {
            title: "Welcome back to Mizan",
            subtitle: "Sign in to manage your Islamic finances",
          },
        },
        signUp: {
          start: {
            title: "Create your Mizan account",
            subtitle: "Start tracking your halal finances today",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Switch>
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            <Route component={HomeRedirect} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <LanguageProvider>
        <WouterRouter base={basePath}>
          <ClerkProviderWithRoutes />
        </WouterRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
