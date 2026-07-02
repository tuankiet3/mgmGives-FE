import { CheckCircle2, Loader2, PlugZap, RefreshCw, Settings, Unplug } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  useConnectWebex,
  useDisconnectWebex,
  useWebexStatus,
} from '@/features/integrations/useWebexIntegration.ts';
import { Button } from '@/shared/components/ui/Button';
import { ROUTES } from '@/shared/constants/routes';

const WEBEX_SIGNUP_URL = 'https://signup.webex.com/sign-up';

const formatConnectedAt = (value: string | null) => {
  if (!value) return null;

  return new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function SettingsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const webexStatus = useWebexStatus();
  const connectWebex = useConnectWebex();
  const disconnectWebex = useDisconnectWebex();

  const status = webexStatus.data;
  const connectedAt = formatConnectedAt(status?.connectedAt ?? null);

  useEffect(() => {
    const webexResult = searchParams.get('webex');
    if (!webexResult) return;

    if (webexResult === 'success') {
      toast.success('Webex connected successfully.');
    } else if (webexResult === 'error') {
      toast.error(searchParams.get('message') || 'Unable to connect Webex.');
    }

    webexStatus.refetch();
    navigate(ROUTES.INTEGRATION_SETTINGS, { replace: true });
  }, [navigate, searchParams, webexStatus]);

  const handleDisconnect = () => {
    if (!status?.connected) return;

    const confirmed = window.confirm('Do you want to disconnect your Webex account?');
    if (!confirmed) return;

    disconnectWebex.mutate();
  };

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
            <Settings className="h-5 w-5" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Settings</h1>
        </div>

        <p className="text-sm text-gray-500 mt-1">Manage your account preferences.</p>
      </div>

      <div className="rounded-xl border border-border bg-white p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <PlugZap className="h-5 w-5" />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-gray-900">Webex</h2>
                <p className="text-sm text-gray-500">
                  Connect your Webex account so meetings you create are hosted by you.
                </p>
              </div>
            </div>

            {webexStatus.isLoading ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Checking Webex status...
              </div>
            ) : status?.connected ? (
              <div className="space-y-1 text-sm text-gray-700">
                <div className="flex items-center gap-2 font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Connected to {status.webexEmail}
                </div>

                {connectedAt && <div className="text-gray-500">Connected at {connectedAt}</div>}

                <div className="text-gray-500">
                  Meeting invitations from Webex will be sent with this account as host.
                </div>
              </div>
            ) : (
              <div className="space-y-1 text-sm text-gray-600">
                <div className="font-medium text-gray-900">Status: Not connected</div>
                <div>Use your Webex account to host meetings you create.</div>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => connectWebex.mutate()}
              disabled={connectWebex.isPending}
            >
              {connectWebex.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : status?.connected ? (
                <RefreshCw className="h-4 w-4" />
              ) : (
                <PlugZap className="h-4 w-4" />
              )}

              {status?.connected ? 'Reconnect' : 'Connect Webex'}
            </Button>

            {!webexStatus.isLoading && !status?.connected && (
              <Button asChild type="button" variant="outline">
                <a href={WEBEX_SIGNUP_URL} target="_blank" rel="noreferrer">
                  Create a Webex account
                </a>
              </Button>
            )}

            {status?.connected && (
              <Button
                type="button"
                variant="outline"
                onClick={handleDisconnect}
                disabled={disconnectWebex.isPending}
              >
                {disconnectWebex.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Unplug className="h-4 w-4" />
                )}
                Disconnect
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
