import { Suspense, useEffect } from "react";

import { ChartPieSliceIcon } from "@phosphor-icons/react/dist/csr/ChartPieSlice";
import { ListBulletsIcon } from "@phosphor-icons/react/dist/csr/ListBullets";
import { SignOutIcon } from "@phosphor-icons/react/dist/csr/SignOut";
import { WalletIcon } from "@phosphor-icons/react/dist/csr/Wallet";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Outlet,
  useLocation,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { z } from "zod";

import { Button } from "../../components/Button";
import { Link } from "../../components/Link";
import LoadingPage from "../../components/LoadingPage";
import LogoMark from "../../components/LogoMark";
import { RouteError, RoutePending } from "../../components/RouteStates";
import { clearCsrfToken } from "../../lib/csrf";
import { yearMonthSchema, type YearMonth } from "../../lib/transaction-month";
import { postLogout } from "../../services/auth/api";
import { useSelectedMonthStore } from "../../stores/selected-month";

const monthSearchSchema = z.object({ month: yearMonthSchema });

export const Route = createFileRoute("/_private")({
  component: PrivateLayout,
  errorComponent: RouteError,
  pendingComponent: RoutePending,
});

function LogoutButton() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const logoutMutation = useMutation({
    mutationFn: postLogout,
    // A limpeza local e o redirecionamento ocorrem mesmo se a API falhar.
    // O cache é limpo depois de sair da área privada para evitar refetch com a sessão encerrada.
    onSettled: async () => {
      clearCsrfToken();
      useSelectedMonthStore.getState().reset();
      await navigate({ replace: true, to: "/login" });
      queryClient.clear();
    },
  });

  return (
    <Button
      variant="ghost"
      size="sm"
      leadingIcon={<SignOutIcon weight="bold" />}
      isPending={logoutMutation.isPending}
      onPress={() => logoutMutation.mutate()}
    >
      Sair
    </Button>
  );
}

/**
 * Mantém no store o mês da tela ativa. Telas sem `month` (contas, categorias, perfil) não mudam o
 * store, então o mês continua valendo ao voltar para Transações, Orçamentos ou Resumo.
 */
function useSyncSelectedMonth() {
  const activeMonth = useRouterState({
    select: (state): YearMonth | undefined => {
      const parsed = monthSearchSchema.safeParse(state.matches.at(-1)?.search);

      return parsed.success ? parsed.data.month : undefined;
    },
  });
  const setMonth = useSelectedMonthStore((state) => state.setMonth);

  useEffect(() => {
    if (activeMonth) {
      setMonth(activeMonth);
    }
  }, [activeMonth, setMonth]);
}

function PrivateNavigation() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const selectedMonth = useSelectedMonthStore((state) => state.month);
  const items = [
    { icon: <ListBulletsIcon aria-hidden="true" />, label: "Transações", to: "/transactions" },
    { icon: <WalletIcon aria-hidden="true" />, label: "Orçamentos", to: "/budgets" },
    { icon: <ChartPieSliceIcon aria-hidden="true" />, label: "Resumo", to: "/summary" },
  ] as const;

  return (
    <nav aria-label="Principal" className="flex items-center gap-1 max-md:justify-self-center">
      {items.map((item) => {
        const isActive = pathname.startsWith(item.to);

        return (
          <Link
            active={isActive}
            aria-current={isActive ? "page" : undefined}
            aria-label={item.label}
            key={item.to}
            leadingIcon={item.icon}
            linkVariant="navigation"
            preload="intent"
            search={{ month: selectedMonth }}
            to={item.to}
            variant="ghost"
          >
            <span className="max-sm:sr-only">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function PrivateLayout() {
  const selectedMonth = useSelectedMonthStore((state) => state.month);

  useSyncSelectedMonth();

  return (
    <div className="min-h-svh overflow-x-clip bg-canvas text-foreground selection:bg-brand-soft selection:text-brand-hover">
      <div className="min-h-svh w-full">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-border bg-surface px-5 py-4 max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:gap-3 max-md:p-4">
          <Link
            className="justify-start! whitespace-nowrap"
            linkVariant="compactBrand"
            preload="intent"
            search={{ month: selectedMonth }}
            to="/transactions"
            aria-label="Economize, ir para transações"
          >
            <LogoMark />
            <span>economize</span>
          </Link>
          <div className="flex items-center gap-4 md:flex-1 md:justify-end">
            <PrivateNavigation />
          </div>
          <LogoutButton />
        </header>

        <main className="min-w-0">
          <Suspense fallback={<LoadingPage className="min-h-[calc(100svh-5.5rem)]" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
