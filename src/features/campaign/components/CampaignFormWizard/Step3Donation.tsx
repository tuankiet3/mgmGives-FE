import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Loader2,
  QrCode,
  RefreshCw,
  Unplug,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  Control,
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import { Controller } from 'react-hook-form';
import { toast } from 'sonner';
import {
  useConnectPayOS,
  useDisconnectPayOS,
  usePayOSStatus,
} from '@/features/integrations/usePayOSIntegration';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { formatNumberWithCommas } from '@/shared/utils/format';
import type { CampaignFormValues } from '../../hooks/useCampaignForm';

interface Step3DonationProps {
  register: UseFormRegister<CampaignFormValues>;
  control: Control<CampaignFormValues>;
  errors: FieldErrors<CampaignFormValues>;
  watch: UseFormWatch<CampaignFormValues>;
  setValue: UseFormSetValue<CampaignFormValues>;
  disabled?: boolean;
}

export function Step3Donation({
  register,
  control,
  errors,
  watch,
  setValue,
  disabled = false,
}: Step3DonationProps) {
  const acceptsMoney = watch('acceptsMoney');
  const method = watch('donationMethod') || 'MANUAL_QR';

  // Derived booleans for which methods are currently active
  const hasManualQR = method === 'MANUAL_QR' || method === 'HYBRID';
  const hasPayOS = method === 'PAYOS' || method === 'HYBRID';

  // Which config panel is visible when both methods are selected (HYBRID)
  const [activePanel, setActivePanel] = useState<'MANUAL_QR' | 'PAYOS'>('MANUAL_QR');

  const { data: payOSStatus, isLoading: loadingPayOSStatus } = usePayOSStatus(
    acceptsMoney && (method === 'PAYOS' || method === 'HYBRID'),
  );
  const connectPayOS = useConnectPayOS();
  const disconnectPayOS = useDisconnectPayOS();

  const [payosClientIdInput, setPayOSClientIdInput] = useState('');
  const [payosApiKeyInput, setPayOSApiKeyInput] = useState('');
  const [payosChecksumKeyInput, setPayOSChecksumKeyInput] = useState('');
  const [showChangeCredentials, setShowChangeCredentials] = useState(false);

  // Toggle a payment method on/off; at least one must remain selected
  const handleMethodToggle = (toggled: 'MANUAL_QR' | 'PAYOS') => {
    if (toggled === 'MANUAL_QR') {
      if (hasManualQR) {
        // Deselect Manual QR — only when HYBRID (both on), leaving PAYOS only
        if (method === 'HYBRID') {
          setValue('donationMethod', 'PAYOS', { shouldDirty: true });
          setActivePanel('PAYOS');
        }
      } else {
        // Add Manual QR — was PAYOS only, become HYBRID
        setValue('donationMethod', 'HYBRID', { shouldDirty: true });
        setActivePanel('MANUAL_QR');
      }
    } else {
      if (hasPayOS) {
        // Deselect PayOS — only when HYBRID (both on), leaving MANUAL_QR only
        if (method === 'HYBRID') {
          setValue('donationMethod', 'MANUAL_QR', { shouldDirty: true });
          setActivePanel('MANUAL_QR');
        }
      } else {
        // Add PayOS — was MANUAL_QR only, become HYBRID
        setValue('donationMethod', 'HYBRID', { shouldDirty: true });
        setActivePanel('PAYOS');
      }
    }
  };

  const handleConnectPayOSSubmit = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    if (!payosClientIdInput.trim() || !payosApiKeyInput.trim() || !payosChecksumKeyInput.trim()) {
      toast.error('All PayOS credentials are required');
      return;
    }
    connectPayOS.mutate(
      {
        clientId: payosClientIdInput.trim(),
        apiKey: payosApiKeyInput.trim(),
        checksumKey: payosChecksumKeyInput.trim(),
      },
      {
        onSuccess: () => {
          setPayOSClientIdInput('');
          setPayOSApiKeyInput('');
          setPayOSChecksumKeyInput('');
          setShowChangeCredentials(false);
        },
      },
    );
  };

  // ─── Bank Info Panel ──────────────────────────────────────────────────────
  const ManualQRPanel = (
    <div className="space-y-4 animate-fadeIn">
      <div className="space-y-1">
        <Label htmlFor="bankName">
          Bank Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="bankName"
          disabled={disabled}
          placeholder="e.g. MBBank, Vietcombank"
          className={errors.bankName ? 'border-red-500' : ''}
          error={!!errors.bankName}
          {...register('bankName')}
        />
        {errors.bankName && <p className="text-xs text-red-500 mt-1">{errors.bankName.message}</p>}
      </div>

      <div className="space-y-1">
        <Label htmlFor="bankAccountNumber">
          Account Number <span className="text-red-500">*</span>
        </Label>
        <Input
          id="bankAccountNumber"
          disabled={disabled}
          placeholder="e.g. 123456789"
          className={errors.bankAccountNumber ? 'border-red-500' : ''}
          error={!!errors.bankAccountNumber}
          {...register('bankAccountNumber')}
        />
        {errors.bankAccountNumber && (
          <p className="text-xs text-red-500 mt-1">{errors.bankAccountNumber.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="bankAccountHolderName">
          Account Holder Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id="bankAccountHolderName"
          disabled={disabled}
          placeholder="e.g. NGUYEN VAN A"
          className={errors.bankAccountHolderName ? 'border-red-500' : ''}
          error={!!errors.bankAccountHolderName}
          {...register('bankAccountHolderName')}
        />
        {errors.bankAccountHolderName && (
          <p className="text-xs text-red-500 mt-1">{errors.bankAccountHolderName.message}</p>
        )}
      </div>
    </div>
  );

  // ─── PayOS Panel ──────────────────────────────────────────────────────────
  const PayOSPanel = (
    <div className="space-y-3 animate-fadeIn">
      <Label>PayOS Account Connection status</Label>

      {loadingPayOSStatus ? (
        <div className="flex items-center gap-2 text-sm text-gray-500 py-2">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Loading connection status...</span>
        </div>
      ) : payOSStatus?.connected ? (
        <div className="space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between bg-white border border-green-200 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-green-100 rounded-full flex items-center justify-center text-green-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">PayOS connected successfully</p>
                <p className="text-xs text-gray-500">
                  Client ID: <span className="font-mono">{payOSStatus.clientId}</span>
                </p>
              </div>
            </div>
            {!disabled && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowChangeCredentials(!showChangeCredentials)}
                  className="flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Change Credentials
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Are you sure you want to disconnect PayOS? This will affect all campaigns using this account.',
                      )
                    ) {
                      disconnectPayOS.mutate();
                    }
                  }}
                  disabled={disconnectPayOS.isPending}
                  className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  {disconnectPayOS.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Unplug className="h-3.5 w-3.5" />
                  )}
                  Disconnect
                </Button>
              </div>
            )}
          </div>

          {showChangeCredentials && !disabled && (
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-xs animate-fadeIn">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
                Update PayOS Credentials
              </h3>
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <Label htmlFor="payosClientIdUpdate" className="text-xs">
                    Client ID
                  </Label>
                  <Input
                    id="payosClientIdUpdate"
                    type="text"
                    placeholder="Enter PayOS Client ID"
                    value={payosClientIdInput}
                    onChange={(e) => setPayOSClientIdInput(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="payosApiKeyUpdate" className="text-xs">
                    API Key
                  </Label>
                  <Input
                    id="payosApiKeyUpdate"
                    type="password"
                    placeholder="Enter PayOS API Key"
                    value={payosApiKeyInput}
                    onChange={(e) => setPayOSApiKeyInput(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="payosChecksumKeyUpdate" className="text-xs">
                    Checksum Key
                  </Label>
                  <Input
                    id="payosChecksumKeyUpdate"
                    type="password"
                    placeholder="Enter PayOS Checksum Key"
                    value={payosChecksumKeyInput}
                    onChange={(e) => setPayOSChecksumKeyInput(e.target.value)}
                  />
                </div>
              </div>
              <Button
                type="button"
                onClick={() => handleConnectPayOSSubmit()}
                disabled={connectPayOS.isPending}
                className="w-full mt-2 flex items-center justify-center gap-1.5 cursor-pointer text-xs"
              >
                {connectPayOS.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Verify & Update Credentials
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800 text-xs leading-relaxed shadow-xs">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-955 mb-0.5">PayOS Not Connected</p>
              <p>
                To use PayOS, connect your credentials below. This connection will also be synced
                with your global Account Settings page.
              </p>
            </div>
          </div>

          {!disabled && (
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-xs">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
                Connect PayOS Credentials
              </h3>
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <Label htmlFor="payosClientId" className="text-xs">
                    Client ID
                  </Label>
                  <Input
                    id="payosClientId"
                    type="text"
                    placeholder="Enter PayOS Client ID"
                    value={payosClientIdInput}
                    onChange={(e) => setPayOSClientIdInput(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="payosApiKey" className="text-xs">
                    API Key
                  </Label>
                  <Input
                    id="payosApiKey"
                    type="password"
                    placeholder="Enter PayOS API Key"
                    value={payosApiKeyInput}
                    onChange={(e) => setPayOSApiKeyInput(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="payosChecksumKey" className="text-xs">
                    Checksum Key
                  </Label>
                  <Input
                    id="payosChecksumKey"
                    type="password"
                    placeholder="Enter PayOS Checksum Key"
                    value={payosChecksumKeyInput}
                    onChange={(e) => setPayOSChecksumKeyInput(e.target.value)}
                  />
                </div>
              </div>
              <Button
                type="button"
                onClick={handleConnectPayOSSubmit}
                disabled={connectPayOS.isPending}
                className="w-full mt-2 flex items-center justify-center gap-1.5 cursor-pointer text-xs"
              >
                {connectPayOS.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Verify & Save Credentials
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Which panel to render in the config area
  const showPanel: 'MANUAL_QR' | 'PAYOS' =
    method === 'HYBRID' ? activePanel : (method as 'MANUAL_QR' | 'PAYOS');

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6">
      <h2 className="text-base font-bold text-gray-900 border-b pb-2">Donation Setup</h2>

      <div className="space-y-6">
        {/* Accepts Money / Accepts Goods */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 rounded-xl p-4">
          <Checkbox
            id="acceptsMoney"
            {...register('acceptsMoney')}
            label="Accepts Monetary Donations"
            disabled={disabled}
          />
          <Checkbox
            id="acceptsGoods"
            {...register('acceptsGoods')}
            label="Accepts Physical Goods"
            disabled={disabled}
          />
        </div>

        {/* Goal Amount + Method Selector */}
        {acceptsMoney && (
          <div className="space-y-4 animate-fadeIn">
            {/* Goal Amount */}
            <div className="space-y-1">
              <Label htmlFor="target">
                Goal amount (VND) <span className="text-red-500">*</span>
              </Label>
              <Controller
                control={control}
                name="target"
                render={({ field }) => (
                  <Input
                    id="target"
                    type="text"
                    disabled={disabled}
                    value={formatNumberWithCommas(field.value)}
                    onChange={(e) => {
                      const rawValue = e.target.value.replace(/\D/g, '');
                      if (rawValue.length > 12) return;
                      field.onChange(rawValue ? Number.parseInt(rawValue, 10) : '');
                    }}
                    onBlur={field.onBlur}
                    placeholder="e.g. 1,000,000"
                    className={errors.target ? 'border-red-500' : ''}
                    error={!!errors.target}
                  />
                )}
              />
              {errors.target && <p className="text-xs text-red-500">{errors.target.message}</p>}
            </div>

            {/* Donation Method Multi-select Cards */}
            <div className="space-y-2">
              <Label>
                Donation Method <span className="text-red-500">*</span>
              </Label>
              <p className="text-xs text-gray-500">
                Select one or both methods. Donors will be able to choose between active methods.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(
                  [
                    {
                      value: 'MANUAL_QR' as const,
                      label: 'Manual QR',
                      icon: Coins,
                      desc: 'Upload a custom bank transfer QR code.',
                      badge: null,
                    },
                    {
                      value: 'PAYOS' as const,
                      label: 'PayOS Gateway',
                      icon: QrCode,
                      desc: 'Receive payments via online QR code redirects.',
                      badge: 'Optional',
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const isSelected = item.value === 'MANUAL_QR' ? hasManualQR : hasPayOS;
                  const canDeselect = isSelected && method === 'HYBRID';

                  return (
                    <div
                      key={item.value}
                      className={`relative flex flex-col p-4 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/20 ring-2 ring-blue-600/10'
                          : 'border-gray-200 bg-white'
                      } ${disabled ? 'opacity-50' : ''}`}
                    >
                      {/* × Remove button — only visible when both are active */}
                      {canDeselect && !disabled && (
                        <button
                          type="button"
                          onClick={() => handleMethodToggle(item.value)}
                          className="absolute top-2 right-2 p-1 rounded-full bg-blue-100 hover:bg-red-100 text-blue-500 hover:text-red-600 transition-colors cursor-pointer"
                          title={`Remove ${item.label}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {/* Clickable card body — adds this method when unselected */}
                      <button
                        type="button"
                        disabled={disabled || isSelected}
                        onClick={() => !isSelected && handleMethodToggle(item.value)}
                        className={`w-full text-left ${isSelected ? 'cursor-default' : 'cursor-pointer'}`}
                      >
                        <div className="flex items-center gap-2 mb-1.5 pr-6">
                          <div
                            className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                              isSelected
                                ? 'border-blue-600 bg-blue-600'
                                : 'border-gray-300 bg-white'
                            }`}
                          >
                            {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                          </div>
                          <Icon
                            className={`h-4 w-4 ${isSelected ? 'text-blue-600' : 'text-gray-400'}`}
                          />
                          <span className="font-bold text-sm text-gray-900">{item.label}</span>
                          {item.badge && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 uppercase tracking-wide ml-1">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 leading-normal pl-6">{item.desc}</p>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Config Panel — with tab switcher when HYBRID (both selected) */}
            <div className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden">
              {/* Tab bar — only when both methods are active */}
              {method === 'HYBRID' && (
                <div className="flex border-b border-gray-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setActivePanel('MANUAL_QR')}
                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer border-b-2 -mb-px ${
                      activePanel === 'MANUAL_QR'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Coins className="h-4 w-4" />
                    Manual QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePanel('PAYOS')}
                    className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer border-b-2 -mb-px ${
                      activePanel === 'PAYOS'
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <QrCode className="h-4 w-4" />
                    PayOS
                  </button>
                </div>
              )}

              {/* Panel content */}
              <div className="p-4">
                {showPanel === 'MANUAL_QR' && ManualQRPanel}
                {showPanel === 'PAYOS' && PayOSPanel}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
