import type { Control, FieldErrors, UseFormRegister, UseFormWatch } from 'react-hook-form';
import { Controller } from 'react-hook-form';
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
  disabled?: boolean;
}

export function Step3Donation({
  register,
  control,
  errors,
  watch,
  disabled = false,
}: Step3DonationProps) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6">
      {/* Dev Warning Banner */}
      <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl p-4 text-sm flex items-start gap-3 shadow-xs">
        <span className="text-lg leading-none">⚠️</span>
        <div>
          <p className="font-semibold text-rose-950">TEMPORARY IMPLEMENTATION</p>
          <p className="text-xs mt-0.5 text-rose-800 leading-relaxed">
            This donation setup section is a placeholder. It will be completely redesigned and
            replaced as part of the donation feature (assigned to @Thanh).
          </p>
        </div>
      </div>

      <h2 className="text-base font-bold text-gray-900 border-b pb-2">Donation Setup</h2>

      <div className="space-y-4">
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
        <div className="space-y-1">
          <Label htmlFor="target">Goal amount (VND)</Label>
          <Controller
            control={control}
            name="target"
            render={({ field }) => (
              <Input
                id="target"
                type="text"
                disabled={disabled || !watch('acceptsMoney')}
                value={watch('acceptsMoney') ? formatNumberWithCommas(field.value) : ''}
                onChange={(e) => {
                  const rawValue = e.target.value.replace(/\D/g, '');
                  field.onChange(rawValue ? Number.parseInt(rawValue, 10) : '');
                }}
                onBlur={field.onBlur}
                placeholder={
                  watch('acceptsMoney') ? '50,000,000' : 'Disabled (accepts money is off)'
                }
                className={errors.target ? 'border-red-500' : ''}
                error={!!errors.target}
              />
            )}
          />
          {errors.target && <p className="text-xs text-red-500">{errors.target.message}</p>}
        </div>
      </div>
    </div>
  );
}
