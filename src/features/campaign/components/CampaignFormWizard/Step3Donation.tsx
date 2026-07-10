import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Loader2,
  QrCode,
  RefreshCw,
  Unplug,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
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
import { getMediaUrl } from '@/shared/utils/media';
import { uploadCampaignQr } from '../../api';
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
  const method = watch('donationMethod') || 'PAYOS';
  const qrImageUrl = watch('qrImageUrl');

  const { data: payOSStatus, isLoading: loadingPayOSStatus } = usePayOSStatus(
    acceptsMoney && (method === 'PAYOS' || method === 'HYBRID'),
  );
  const connectPayOS = useConnectPayOS();
  const disconnectPayOS = useDisconnectPayOS();

  // PayOS Connection inputs state
  const [payosClientIdInput, setPayOSClientIdInput] = useState('');
  const [payosApiKeyInput, setPayOSApiKeyInput] = useState('');
  const [payosChecksumKeyInput, setPayOSChecksumKeyInput] = useState('');
  const [isUploadingQr, setIsUploadingQr] = useState(false);
  const [showChangeCredentials, setShowChangeCredentials] = useState(false);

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

  const onDropQr = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      setIsUploadingQr(true);
      try {
        const filename = await uploadCampaignQr(file);
        const fullUrl = getMediaUrl(filename);
        setValue('qrImageUrl', fullUrl, { shouldDirty: true, shouldValidate: true });
        toast.success('QR Code uploaded successfully!');
      } catch (err) {
        const error = err as { message?: string };
        toast.error(error.message || 'Failed to upload QR Code');
      } finally {
        setIsUploadingQr(false);
      }
    },
    [setValue],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropQr,
    accept: { 'image/*': [] },
    maxFiles: 1,
    disabled: disabled || isUploadingQr,
  });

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

        {/* Goal Amount (VND) */}
        {acceptsMoney && (
          <div className="space-y-4 animate-fadeIn">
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
                      field.onChange(rawValue ? Number.parseInt(rawValue, 10) : '');
                    }}
                    onBlur={field.onBlur}
                    placeholder="e.g. 50,000,000"
                    className={errors.target ? 'border-red-500' : ''}
                    error={!!errors.target}
                  />
                )}
              />
              {errors.target && <p className="text-xs text-red-500">{errors.target.message}</p>}
            </div>

            {/* Donation Method Selector */}
            <div className="space-y-2">
              <Label>
                Donation Method <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    value: 'PAYOS',
                    label: 'PayOS Gateway',
                    icon: QrCode,
                    desc: 'Receive payments via online QR code redirects.',
                  },
                  {
                    value: 'MANUAL_QR',
                    label: 'Manual QR',
                    icon: Coins,
                    desc: 'Upload a custom bank transfer QR code.',
                  },
                  {
                    value: 'HYBRID',
                    label: 'Hybrid Mode',
                    icon: Wallet,
                    desc: 'Allow donors to choose either PayOS or Manual transfer.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = method === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        setValue('donationMethod', item.value as 'PAYOS' | 'MANUAL_QR' | 'HYBRID', {
                          shouldDirty: true,
                        })
                      }
                      className={`flex flex-col items-start p-4 rounded-xl border text-left transition-all select-none cursor-pointer ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/20 ring-2 ring-blue-600/10'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/50'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Icon
                          className={`h-5 w-5 ${isSelected ? 'text-blue-600' : 'text-gray-400'}`}
                        />
                        <span className="font-bold text-sm text-gray-900">{item.label}</span>
                      </div>
                      <p className="text-xs text-gray-500 leading-normal">{item.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conditional QR Upload Area */}
            {(method === 'MANUAL_QR' || method === 'HYBRID') && (
              <div className="space-y-3 bg-gray-50 rounded-xl p-4 border border-gray-100 animate-fadeIn">
                <div className="space-y-1">
                  <Label>
                    Transfer QR Code Image <span className="text-red-500">*</span>
                  </Label>
                  <p className="text-xs text-gray-500 mb-2">
                    Upload your personal VietQR or custom bank transfer QR code.
                  </p>

                  {qrImageUrl ? (
                    <div className="relative w-48 h-48 border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm flex items-center justify-center">
                      <img
                        src={qrImageUrl}
                        alt="Campaign QR Code"
                        className="w-full h-full object-contain p-2"
                      />
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() =>
                            setValue('qrImageUrl', null, {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                          className="absolute top-1.5 right-1.5 p-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-full cursor-pointer transition-colors"
                          title="Remove QR Code"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div
                      {...getRootProps()}
                      className={`w-full border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                        isDragActive
                          ? 'border-blue-500 bg-blue-50/30'
                          : 'border-gray-300 hover:border-blue-400 bg-white'
                      } ${errors.qrImageUrl ? 'border-red-500 bg-red-50/10' : ''}`}
                    >
                      <input {...getInputProps()} />
                      {isUploadingQr ? (
                        <Loader2 className="h-8 w-8 text-blue-600 animate-spin mb-2" />
                      ) : (
                        <Upload className="h-8 w-8 text-gray-400 mb-2" />
                      )}
                      <p className="text-sm font-semibold text-gray-700">
                        {isDragActive
                          ? 'Drop QR code here'
                          : 'Drag & drop bank QR code, or click to browse'}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Supports PNG, JPG (Max 5MB)</p>
                    </div>
                  )}
                  {errors.qrImageUrl && (
                    <p className="text-xs text-red-500 mt-1">{errors.qrImageUrl.message}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <Label htmlFor="qrBankInfo">Bank Account Information (Optional)</Label>
                  <Input
                    id="qrBankInfo"
                    disabled={disabled}
                    placeholder="e.g. MBBank: 123456789 - ACCOUNT HOLDER NAME"
                    {...register('qrBankInfo')}
                  />
                  <p className="text-[10px] text-gray-400">
                    This text will be shown directly below the QR code to help donors type
                    credentials manually.
                  </p>
                </div>
              </div>
            )}

            {/* Conditional PayOS status or Connection form */}
            {(method === 'PAYOS' || method === 'HYBRID') && (
              <div className="space-y-3 bg-gray-50 rounded-xl p-4 border border-gray-100 animate-fadeIn">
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
                          <p className="text-sm font-bold text-gray-900">
                            PayOS connected successfully
                          </p>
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
                          To use PayOS, connect your credentials below. This connection will also be
                          synced with your global Account Settings page.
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
            )}
          </div>
        )}
      </div>
    </div>
  );
}
