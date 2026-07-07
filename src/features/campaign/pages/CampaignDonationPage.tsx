import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Gift,
  MapPin,
  Package2,
  Pill,
  QrCode,
  Shirt,
  Truck,
  User,
  Utensils,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getCampaign } from '@/features/campaign/api';
import type { CampaignResponse as Campaign } from '@/features/campaign/types';
import {
  cancelPayOSDonation,
  createDonation,
  createPayOSDonation,
  verifyPayOSDonation,
} from '@/features/donations/api';
import { donationQueryKeys } from '@/features/donations/constants/queryKeys';
import type { DonationPayload, PayOSResponseData } from '@/features/donations/types/types';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';

interface BankInfo {
  bin: string;
  name: string;
  shortName: string;
  code: string;
}

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  IN_PROGRESS: 'In Progress',
  REJECTED: 'Rejected',
  COMPLETED: 'Completed',
};

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case 'APPROVED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    case 'IN_PROGRESS':
      return 'bg-blue-50 text-blue-700 border-blue-100';
    case 'PENDING':
      return 'bg-amber-50 text-amber-750 border-amber-150';
    case 'REJECTED':
      return 'bg-red-50 text-red-700 border-red-100';
    case 'COMPLETED':
      return 'bg-gray-50 text-gray-700 border-gray-200';
    default:
      return 'bg-blue-50 text-blue-700 border-blue-100';
  }
};

const COMMON_BANKS: Record<string, string> = {
  '970422': 'MBBank - Ngân hàng TMCP Quân đội',
  '970415': 'VietinBank - Ngân hàng Công Thương Việt Nam',
  '970436': 'Vietcombank - Ngân hàng Ngoại thương Việt Nam',
  '970418': 'BIDV - Ngân hàng Đầu tư và Phát triển Việt Nam',
  '970405': 'Agribank - Ngân hàng Nông nghiệp & Phát triển Nông thôn Việt Nam',
  '970407': 'Techcombank - Ngân hàng Kỹ thương Việt Nam',
  '970416': 'ACB - Ngân hàng Á Châu',
  '970432': 'VPBank - Ngân hàng Việt Nam Thịnh Vượng',
  '970423': 'TPBank - Ngân hàng Tiên Phong',
  '970403': 'Sacombank - Ngân hàng Sài Gòn Thương Tín',
  '970437': 'HDBank - Ngân hàng Phát triển TP.HCM',
  '970425': 'ABBANK - Ngân hàng An Bình',
};

const QUICK_AMOUNTS = [
  100000, 200000, 300000, 500000, 800000, 1300000, 2100000, 3400000, 5500000, 8900000,
];

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const apiError = error as {
      errors?: Record<string, unknown>;
      message?: unknown;
      result?: Record<string, unknown>;
    };

    const fieldErrors = apiError.errors ?? apiError.result;
    const fieldError = fieldErrors
      ? Object.values(fieldErrors).find((value) => typeof value === 'string' && value.trim())
      : undefined;

    if (typeof fieldError === 'string') {
      return fieldError;
    }

    const message = apiError.message;

    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
};

export default function CampaignDonationPage() {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'MONEY' | 'GOODS'>('MONEY');

  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [displayAmount, setDisplayAmount] = useState('');
  const [anonymous, setAnonymous] = useState(false);

  const [isSubmittingPayOS, setIsSubmittingPayOS] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'PAYOS' | 'MANUAL_QR'>('PAYOS');
  const [isSubmittingManualQR, setIsSubmittingManualQR] = useState(false);
  const [payOSInfo, setPayOSInfo] = useState<PayOSResponseData | null>(null);
  const [banks, setBanks] = useState<BankInfo[]>([]);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const [goodsDescription, setGoodsDescription] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [goodsAnonymous, setGoodsAnonymous] = useState(false);
  const [isSubmittingGoods, setIsSubmittingGoods] = useState(false);

  const [message, setMessage] = useState('');
  const [goodsCategories, setGoodsCategories] = useState<string[]>(['FOOD']);
  const [deliveryMethod, setDeliveryMethod] = useState('COURIER');

  const refreshAfterConfirmedDonation = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: donationQueryKeys.myDonations });
    queryClient.invalidateQueries({ queryKey: donationQueryKeys.adminDonations });
    queryClient.invalidateQueries({ queryKey: donationQueryKeys.campaignDonations(campaignId) });
    queryClient.invalidateQueries({ queryKey: ['campaign', String(campaignId)] });
    queryClient.invalidateQueries({ queryKey: ['campaign', campaignId] });
    queryClient.invalidateQueries({ queryKey: ['campaigns'] });
  }, [queryClient, campaignId]);

  const handleTabChange = (tab: 'MONEY' | 'GOODS') => {
    setActiveTab(tab);
    setMessage('');
  };

  useEffect(() => {
    const fetchCampaignData = async () => {
      try {
        setLoading(true);

        const res = await getCampaign(campaignId);

        if (res.success) {
          setCampaign(res.result);
          return;
        }

        toast.error(res.message || 'Failed to load campaign.');
      } catch (err) {
        console.error(err);
        toast.error('Failed to load campaign details.');
      } finally {
        setLoading(false);
      }
    };

    if (campaignId) {
      fetchCampaignData();
    }
  }, [campaignId]);

  useEffect(() => {
    if (campaign) {
      setSelectedMethod(campaign.donationMethod === 'MANUAL_QR' ? 'MANUAL_QR' : 'PAYOS');
    }
  }, [campaign]);

  // Handle PayOS redirect back to this page
  useEffect(() => {
    const paymentStatus = searchParams.get('paymentStatus');
    const donationIdParam = searchParams.get('donationId');

    if (paymentStatus === 'cancel' && donationIdParam) {
      cancelPayOSDonation(Number(donationIdParam))
        .then(() => {
          toast.error('You have cancelled the donation.');
        })
        .catch(console.error);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Fetch VietQR bank list
  useEffect(() => {
    fetch('https://api.vietqr.io/v2/banks')
      .then((res) => res.json())
      .then((res) => {
        if (res.code === '00' && Array.isArray(res.data)) {
          setBanks(res.data);
        }
      })
      .catch((err) => {
        console.error('Error fetching banks from VietQR:', err);
      });
  }, []);

  const getBankDisplayName = useCallback(
    (binCode?: string) => {
      if (!binCode) return 'VietQR Partner Bank';
      const found = banks.find((b) => b.bin === binCode);
      if (found) {
        return `${found.shortName} - ${found.name}`;
      }
      return COMMON_BANKS[binCode] || `VietQR Partner Bank (${binCode})`;
    },
    [banks],
  );

  // Auto check payment status
  const checkPaymentStatus = useCallback(async () => {
    if (!payOSInfo || paymentSuccess) return;

    try {
      const res = await verifyPayOSDonation(payOSInfo.donationId);
      if (res.success) {
        setPaymentSuccess(true);
        toast.success('Donation processed successfully! Thank you!');
      }
    } catch (err) {
      console.error('Error auto-verifying payment:', err);
    }
  }, [payOSInfo, paymentSuccess]);

  useEffect(() => {
    if (!payOSInfo || paymentSuccess) return;

    const timer = setInterval(() => {
      checkPaymentStatus();
    }, 5000);

    return () => clearInterval(timer);
  }, [payOSInfo, paymentSuccess, checkPaymentStatus]);

  // Auto redirect after successful payment
  useEffect(() => {
    if (!paymentSuccess) return;

    refreshAfterConfirmedDonation();

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          navigate(`/campaigns/${campaignId}`, { replace: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [paymentSuccess, campaignId, navigate, refreshAfterConfirmedDonation]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleAmountChange = (val: string) => {
    const cleanValue = val.replace(/\D/g, '');

    if (cleanValue === '') {
      setAmount(undefined);
      setDisplayAmount('');
      return;
    }

    const numValue = Number(cleanValue);
    setAmount(numValue);
    setDisplayAmount(new Intl.NumberFormat('vi-VN').format(numValue));
  };

  const handleManualQRSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (amount == null) {
      toast.error('Amount is required for money donations');
      return;
    }

    if (amount <= 0) {
      toast.error('Amount must be greater than zero');
      return;
    }

    if (!transactionId.trim()) {
      toast.error('Transaction ID / reference code is required');
      return;
    }

    try {
      setIsSubmittingManualQR(true);

      const res = await createDonation({
        campaignId,
        donationType: 'MONEY',
        amount,
        transactionId: transactionId.trim(),
        anonymous,
        message: message.trim() || undefined,
      });

      if (res.success) {
        toast.success('Your donation record has been submitted for verification! Thank you!');
        refreshAfterConfirmedDonation();
        navigate(`/campaigns/${campaignId}`);
        return;
      }

      toast.error(res.message || 'Failed to submit donation.');
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmittingManualQR(false);
    }
  };

  const handlePayOSCheckout = async (e: React.FormEvent) => {
    e.preventDefault();

    if (amount == null) {
      toast.error('Amount is required for money donations');
      return;
    }

    if (amount <= 0) {
      toast.error('Amount must be greater than zero');
      return;
    }

    try {
      setIsSubmittingPayOS(true);

      const res = await createPayOSDonation({
        campaignId,
        amount,
        anonymous,
        message: message.trim() || undefined,
      });

      if (res.success && res.result) {
        setPayOSInfo(res.result);
        toast.success('Payment QR Code generated successfully!');
        return;
      }

      toast.error(res.message || 'Failed to create payment link.');
    } catch (err) {
      console.error(err);
      toast.error(getErrorMessage(err, 'Failed to create payment link.'));
    } finally {
      setIsSubmittingPayOS(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!payOSInfo) return;
    try {
      await cancelPayOSDonation(payOSInfo.donationId);
      toast.error('You have cancelled the donation.');
      setPayOSInfo(null);
    } catch (err) {
      console.error(err);
      setPayOSInfo(null);
    }
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  const handleCategoryToggle = (value: string) => {
    setGoodsCategories((prev) => {
      if (prev.includes(value)) {
        if (prev.length === 1) {
          toast.error('Please select at least one category');
          return prev;
        }
        return prev.filter((c) => c !== value);
      } else {
        return [...prev, value];
      }
    });
  };

  const handleSubmitGoods = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!goodsDescription.trim()) {
      toast.error('Please describe the goods you wish to donate');
      return;
    }

    if (deliveryMethod === 'COURIER' && !transactionId.trim()) {
      toast.error('Please provide a Shipping Slip / Tracking ID');
      return;
    }

    try {
      setIsSubmittingGoods(true);

      const payload: DonationPayload = {
        campaignId,
        donationType: 'GOODS',
        goodsDescription,
        transactionId: deliveryMethod === 'COURIER' ? transactionId : '',
        anonymous: goodsAnonymous,
        message: message.trim() || undefined,
        goodsCategory: goodsCategories.join(','),
        deliveryMethod,
      };

      const res = await createDonation(payload);

      if (res.success) {
        refreshAfterConfirmedDonation();
        navigate(`/campaigns/${campaignId}`);
        return;
      }

      toast.error(res.message || 'Failed to submit goods donation.');
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmittingGoods(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-gray-400 font-medium animate-pulse text-sm">
          Loading campaign donation page...
        </div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">Campaign not found.</p>
        <Link to="/campaigns">
          <Button variant="outline">Back to Campaigns</Button>
        </Link>
      </div>
    );
  }

  const isClosed =
    campaign.status === 'COMPLETED' ||
    (!!campaign.endDate && new Date(campaign.endDate) < new Date());

  if (isClosed) {
    return (
      <div className="max-w-md mx-auto text-center py-12 space-y-4">
        <div className="h-12 w-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 mx-auto">
          <Clock className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Campaign is Closed</h2>
        <p className="text-sm text-gray-500">
          This campaign is no longer accepting donations. Thank you for your interest!
        </p>
        <Link to={`/campaigns/${campaignId}`}>
          <Button variant="outline">Back to Campaign Details</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to={`/campaigns/${campaignId}`}
          className="h-9 w-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <span className="text-xs font-semibold text-gray-400">Back to Campaign Detail</span>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white shadow-lg overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50/50">
          <div className="flex justify-between items-start gap-4 flex-wrap">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                Supporting Campaign
              </span>
              <h1 className="text-lg md:text-xl font-bold text-gray-900 leading-tight">
                {campaign.title}
              </h1>
            </div>
            <Badge
              className={`text-[10px] uppercase font-bold border ${getStatusBadgeClass(campaign.status)}`}
              variant="secondary"
            >
              {STATUS_LABELS[campaign.status] || campaign.status}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 font-medium border-t border-gray-200/60 mt-4 pt-3">
            <div className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-gray-400" />
              <span>
                Created by:{' '}
                <span className="font-semibold text-gray-700">{campaign.creatorName}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              <span>
                Ends on:{' '}
                <span className="font-semibold text-gray-700">
                  {campaign.endDate ? formatDate(campaign.endDate) : 'N/A'}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex border-b border-gray-100 p-2 bg-gray-50/20">
          <button
            type="button"
            onClick={() => handleTabChange('MONEY')}
            className={`flex-1 py-3 text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'MONEY'
                ? 'bg-white text-blue-600 shadow-sm border border-gray-200/60'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Coins
              className={`h-4 w-4 ${activeTab === 'MONEY' ? 'text-blue-500' : 'text-gray-400'}`}
            />
            {campaign.donationMethod === 'PAYOS'
              ? 'Donate Money (PayOS)'
              : campaign.donationMethod === 'MANUAL_QR'
                ? 'Donate Money (Manual QR)'
                : 'Donate Money'}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('GOODS')}
            className={`flex-1 py-3 text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'GOODS'
                ? 'bg-white text-blue-600 shadow-sm border border-gray-200/60'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            <Gift
              className={`h-4 w-4 ${activeTab === 'GOODS' ? 'text-indigo-500' : 'text-gray-400'}`}
            />
            Donate Goods
          </button>
        </div>

        {activeTab === 'MONEY' ? (
          payOSInfo ? (
            paymentSuccess ? (
              <div className="p-6 md:p-8 space-y-6 text-center animate-fadeIn">
                <div className="flex flex-col items-center justify-center space-y-4 py-8">
                  <div className="h-16 w-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 animate-bounce animate-duration-1000">
                    <CheckCircle2 className="h-10 w-10" />
                  </div>
                  <h2 className="text-2xl font-extrabold text-gray-900">
                    Thank You for Your Donation!
                  </h2>
                  <p className="text-sm text-gray-600 max-w-md mx-auto">
                    Your payment has been successfully processed and verified. Thank you for your
                    generous support of this campaign!
                  </p>
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 w-full max-w-sm">
                    <p className="text-xs text-emerald-800 font-semibold">
                      Redirecting to Campaign Detail page in{' '}
                      <span className="text-sm font-bold">{countdown}</span> seconds...
                    </p>
                    <div className="w-full bg-emerald-200 h-1.5 rounded-full mt-2 overflow-hidden">
                      <div
                        className="bg-emerald-600 h-1.5 rounded-full transition-all duration-1000"
                        style={{ width: `${(countdown / 5) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 md:p-8 space-y-6 text-center animate-fadeIn">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <QrCode className="h-6 w-6 text-blue-600" />
                  <h2 className="text-xl font-extrabold text-gray-900">Scan QR Code to Pay</h2>
                </div>
                <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
                  Please scan the QR code below with any mobile banking app to complete your
                  donation securely.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50/50 p-6 rounded-2xl border border-gray-100 max-w-2xl mx-auto text-left">
                  {/* QR Code Column */}
                  <div className="flex flex-col items-center justify-center bg-white p-4 rounded-xl border border-gray-200/60 shadow-sm">
                    {payOSInfo.qrCode ? (
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
                          payOSInfo.qrCode,
                        )}`}
                        alt="VietQR Payment Code"
                        className="w-[200px] h-[200px] object-contain select-none"
                      />
                    ) : (
                      <div className="w-[200px] h-[200px] bg-gray-100 flex items-center justify-center text-xs text-gray-400">
                        Generating QR...
                      </div>
                    )}
                  </div>

                  {/* Transfer Info Column */}
                  <div className="space-y-4 flex flex-col justify-center">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Bank Name / Bin
                      </span>
                      <div className="text-sm font-semibold text-gray-800 bg-white px-2.5 py-1.5 rounded-lg border border-gray-200/50">
                        {getBankDisplayName(payOSInfo.bin)}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Account Number
                      </span>
                      <div className="text-sm font-bold text-gray-900 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-gray-200/50">
                        <span>{payOSInfo.accountNumber}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(payOSInfo.accountNumber || '', 'Account Number')
                          }
                          className="text-blue-600 hover:text-blue-700 p-1 hover:bg-blue-50 rounded cursor-pointer"
                          title="Copy Account Number"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Account Holder
                      </span>
                      <div className="text-sm font-semibold text-gray-800 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-gray-200/50">
                        <span>{payOSInfo.accountName}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(payOSInfo.accountName || '', 'Account Holder')
                          }
                          className="text-blue-600 hover:text-blue-700 p-1 hover:bg-blue-50 rounded cursor-pointer"
                          title="Copy Account Holder"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Amount (VND)
                      </span>
                      <div className="text-sm font-bold text-emerald-600 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-gray-200/50">
                        <span>{new Intl.NumberFormat('vi-VN').format(payOSInfo.amount)} đ</span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(String(payOSInfo.amount), 'Amount')}
                          className="text-blue-600 hover:text-blue-700 p-1 hover:bg-blue-50 rounded cursor-pointer"
                          title="Copy Amount"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Transaction Description
                      </span>
                      <div className="text-sm font-bold text-blue-700 flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-gray-200/50">
                        <span className="break-all">{payOSInfo.description}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(payOSInfo.description || '', 'Description')}
                          className="text-blue-600 hover:text-blue-700 p-1 hover:bg-blue-50 rounded cursor-pointer shrink-0"
                          title="Copy Description"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center pt-6 max-w-2xl mx-auto border-t border-gray-100 mt-6">
                  <Button
                    type="button"
                    onClick={handleCancelPayment}
                    variant="outline"
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 px-8 py-2.5 rounded-xl cursor-pointer text-sm font-semibold transition-colors"
                  >
                    Cancel Donation
                  </Button>
                </div>
              </div>
            )
          ) : (
            <div className="space-y-6">
              {/* Sub-picker for Hybrid Mode */}
              {campaign.donationMethod === 'HYBRID' && (
                <div className="px-6 md:px-8 pt-6 pb-0">
                  <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMethod('PAYOS');
                        setAmount(undefined);
                        setDisplayAmount('');
                      }}
                      className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        selectedMethod === 'PAYOS'
                          ? 'bg-white text-blue-755 shadow-xs'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <QrCode className="h-4 w-4" /> PayOS Gateway
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMethod('MANUAL_QR');
                        setAmount(undefined);
                        setDisplayAmount('');
                      }}
                      className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        selectedMethod === 'MANUAL_QR'
                          ? 'bg-white text-emerald-755 shadow-xs'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <Coins className="h-4 w-4" /> Manual QR Transfer
                    </button>
                  </div>
                </div>
              )}

              {selectedMethod === 'PAYOS' ? (
                <div className="p-6 md:p-8 space-y-6">
                  <form onSubmit={handlePayOSCheckout} className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="amount">
                        Donation Amount (VND) <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        id="amount"
                        type="text"
                        placeholder="e.g. 50.000, 100.000, 200.000"
                        value={displayAmount}
                        onChange={(e) => handleAmountChange(e.target.value)}
                        required
                      />

                      <div className="flex flex-wrap gap-2 mt-2">
                        {QUICK_AMOUNTS.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => {
                              setAmount(amt);
                              setDisplayAmount(new Intl.NumberFormat('vi-VN').format(amt));
                            }}
                            className="px-4 py-2 text-xs font-semibold rounded-lg bg-gray-50 text-gray-650 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all border border-gray-200/50 cursor-pointer"
                          >
                            {new Intl.NumberFormat('vi-VN').format(amt)} đ
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <Label htmlFor="moneyMessage" className="font-semibold text-gray-700">
                          Leave a dedication (optional)
                        </Label>
                        <span
                          className={`text-[10px] ${
                            message.length > 280
                              ? 'text-red-500 font-bold'
                              : 'text-gray-400 font-medium'
                          }`}
                        >
                          {message.length} / 280
                        </span>
                      </div>
                      <textarea
                        id="moneyMessage"
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value.slice(0, 280))}
                        placeholder="Leave a dedication (optional)"
                        className="flex w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                        maxLength={280}
                      />
                    </div>

                    <div className="py-2 border-y border-gray-100/80">
                      <Checkbox
                        id="anonymous"
                        checked={anonymous}
                        onChange={(e) => setAnonymous(e.target.checked)}
                        label={
                          <div className="grid gap-0.5 leading-none">
                            <span className="font-semibold text-gray-700 text-sm">
                              Donate Anonymously
                            </span>
                            <span className="text-xs text-gray-500 font-normal leading-normal">
                              Your name will not be shown publicly on the campaign supporters board.
                            </span>
                          </div>
                        }
                      />
                    </div>

                    <div className="pt-2">
                      <Button
                        type="submit"
                        disabled={isSubmittingPayOS || !amount || amount <= 0}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmittingPayOS ? 'Redirecting to PayOS...' : 'Pay with PayOS (VietQR)'}
                      </Button>
                    </div>
                  </form>
                </div>
              ) : (
                <form
                  onSubmit={handleManualQRSubmit}
                  className="p-6 md:p-8 space-y-5 animate-fadeIn"
                >
                  <div className="bg-gray-50 rounded-2xl p-6 border border-gray-150 flex flex-col md:flex-row gap-6 items-center">
                    <div className="w-48 h-48 border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm flex items-center justify-center shrink-0">
                      {campaign.qrImageUrl ? (
                        <img
                          src={campaign.qrImageUrl}
                          alt="VietQR Payment Code"
                          className="w-full h-full object-contain p-2"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center text-xs text-gray-400">
                          No QR Code uploaded
                        </div>
                      )}
                    </div>
                    <div className="space-y-3 w-full">
                      <h3 className="text-sm font-bold text-gray-900">Transfer Instructions</h3>
                      <p className="text-xs text-gray-550 leading-relaxed">
                        1. Scan the QR code with any banking app to transfer manually.
                        <br />
                        2. Transfer the exact amount first, then input the details below.
                      </p>
                      {campaign.qrBankInfo && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Bank details
                          </span>
                          <div className="text-sm font-semibold text-gray-800 bg-white px-3 py-2 rounded-xl border border-gray-205 flex items-center justify-between">
                            <span>{campaign.qrBankInfo}</span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(campaign.qrBankInfo || '', 'Bank details')
                              }
                              className="text-blue-600 hover:text-blue-700 p-1 hover:bg-blue-50 rounded cursor-pointer"
                              title="Copy details"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="manualAmount">
                      Donation Amount (VND) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="manualAmount"
                      type="text"
                      placeholder="e.g. 50.000, 100.000, 200.000"
                      value={displayAmount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      required
                    />

                    <div className="flex flex-wrap gap-2 mt-2">
                      {QUICK_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setAmount(amt);
                            setDisplayAmount(new Intl.NumberFormat('vi-VN').format(amt));
                          }}
                          className="px-4 py-2 text-xs font-semibold rounded-lg bg-gray-50 text-gray-650 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all border border-gray-200/50 cursor-pointer"
                        >
                          {new Intl.NumberFormat('vi-VN').format(amt)} đ
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="manualTxId">
                      Transaction ID / Reference Code <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="manualTxId"
                      placeholder="e.g. BANK-98317 or FT2607xxx"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      required
                    />
                    <p className="text-[10px] text-gray-400">
                      Please provide the transaction transfer reference/ID from your banking
                      receipt.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label htmlFor="manualMessage" className="font-semibold text-gray-700">
                        Leave a dedication (optional)
                      </Label>
                      <span
                        className={`text-[10px] ${
                          message.length > 280
                            ? 'text-red-500 font-bold'
                            : 'text-gray-400 font-medium'
                        }`}
                      >
                        {message.length} / 280
                      </span>
                    </div>
                    <textarea
                      id="manualMessage"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value.slice(0, 280))}
                      placeholder="Leave a dedication (optional)"
                      className="flex w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                      maxLength={280}
                    />
                  </div>

                  <div className="py-2 border-y border-gray-100/80">
                    <Checkbox
                      id="manualAnonymous"
                      checked={anonymous}
                      onChange={(e) => setAnonymous(e.target.checked)}
                      label={
                        <div className="grid gap-0.5 leading-none">
                          <span className="font-semibold text-gray-700 text-sm">
                            Donate Anonymously
                          </span>
                          <span className="text-xs text-gray-500 font-normal leading-normal">
                            Your name will not be shown publicly on the campaign supporters board.
                          </span>
                        </div>
                      }
                    />
                  </div>

                  <div className="pt-2">
                    <Button
                      type="submit"
                      disabled={
                        isSubmittingManualQR || !amount || amount <= 0 || !transactionId.trim()
                      }
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmittingManualQR ? 'Submitting...' : "I've Completed the Transfer"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )
        ) : (
          <form onSubmit={handleSubmitGoods} className="p-6 md:p-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="goodsDescription">
                Description of Goods <span className="text-red-500">*</span>
              </Label>
              <textarea
                id="goodsDescription"
                rows={3}
                value={goodsDescription}
                onChange={(e) => setGoodsDescription(e.target.value)}
                placeholder="e.g. 10 warm blankets, 5 boxes of canned milk, jackets, clothes..."
                className="flex w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                required
              />
            </div>

            <div className="space-y-3">
              <Label className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                Category <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { value: 'FOOD', label: 'Food / Foodstuff', icon: Utensils },
                  { value: 'CLOTHING', label: 'Clothing / Footwear', icon: Shirt },
                  { value: 'MEDICAL', label: 'Medical Supplies', icon: Pill },
                  { value: 'EDUCATION', label: 'Education / Books', icon: BookOpen },
                  { value: 'OTHER', label: 'Other Items', icon: Package2 },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = goodsCategories.includes(cat.value);

                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => handleCategoryToggle(cat.value)}
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border text-center transition-all cursor-pointer group select-none relative ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/10 shadow-sm scale-[1.02]'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/50 hover:scale-[1.01]'
                      }`}
                    >
                      <div
                        className={`p-2.5 rounded-lg border transition-all mb-2.5 ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-gray-50 text-gray-500 border-gray-100 group-hover:bg-white'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`text-xs font-semibold leading-tight ${
                          isSelected ? 'text-blue-700 font-bold' : 'text-gray-600'
                        }`}
                      >
                        {cat.label}
                      </span>
                      {isSelected && (
                        <div className="absolute top-2 right-2 h-4 w-4 bg-blue-600 text-white rounded-full flex items-center justify-center">
                          <CheckCircle2 className="h-3 w-3" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <Label className="font-bold text-gray-800 text-sm flex items-center gap-1.5">
                Delivery Method <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    value: 'COURIER',
                    label: 'Ship via carrier',
                    description:
                      'Ship items to our office via post or courier service (SPX, VNPost, etc.)',
                    icon: Truck,
                  },
                  {
                    value: 'IN_PERSON',
                    label: 'Deliver In-Person',
                    description: 'Bring the donation directly to the mgm collection center office',
                    icon: MapPin,
                  },
                ].map((method) => {
                  const Icon = method.icon;
                  const isSelected = deliveryMethod === method.value;

                  return (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => {
                        setDeliveryMethod(method.value);

                        if (method.value !== 'COURIER') {
                          setTransactionId('');
                        }
                      }}
                      className={`flex items-start p-4 rounded-xl border text-left transition-all cursor-pointer group select-none relative gap-3.5 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/10 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/50'
                      }`}
                    >
                      <div
                        className={`p-3 rounded-xl border transition-all shrink-0 ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-gray-50 text-gray-500 border-gray-100 group-hover:bg-white'
                        }`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="space-y-1 pr-6">
                        <div
                          className={`text-sm font-bold leading-tight ${
                            isSelected ? 'text-blue-700' : 'text-gray-800'
                          }`}
                        >
                          {method.label}
                        </div>
                        <div className="text-xs text-gray-500 leading-normal font-medium">
                          {method.description}
                        </div>
                      </div>
                      {isSelected && (
                        <div className="absolute top-4 right-4 h-5 w-5 bg-blue-600 text-white rounded-full flex items-center justify-center">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {deliveryMethod === 'COURIER' && (
              <div className="space-y-2">
                <Label htmlFor="shippingId">
                  Shipping Slip / Carrier Tracking ID <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="shippingId"
                  placeholder="e.g. SPX-9382103, VNPOST-83719"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  required
                />
                <p className="text-[11px] text-gray-500 leading-normal">
                  Enter your courier receipt number, tracking ID, or shipping slip reference.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="goodsMessage" className="font-semibold text-gray-700">
                  Leave a dedication (optional)
                </Label>
                <span
                  className={`text-[10px] ${
                    message.length > 280 ? 'text-red-500 font-bold' : 'text-gray-400 font-medium'
                  }`}
                >
                  {message.length} / 280
                </span>
              </div>
              <textarea
                id="goodsMessage"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 280))}
                placeholder="Leave a dedication (optional)"
                className="flex w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                maxLength={280}
              />
            </div>

            <div className="py-2 border-y border-gray-100/80">
              <Checkbox
                id="goodsAnonymous"
                checked={goodsAnonymous}
                onChange={(e) => setGoodsAnonymous(e.target.checked)}
                label={
                  <div className="grid gap-0.5 leading-none">
                    <span className="font-semibold text-gray-700 text-sm">Donate Anonymously</span>
                    <span className="text-xs text-gray-500 font-normal leading-normal">
                      Your name will not be shown publicly on the campaign supporters board.
                    </span>
                  </div>
                }
              />
            </div>

            <div className="pt-2 flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/campaigns/${campaignId}`)}
                disabled={isSubmittingGoods}
                className="flex-1 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  isSubmittingGoods ||
                  !goodsDescription.trim() ||
                  (deliveryMethod === 'COURIER' && !transactionId.trim())
                }
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmittingGoods ? 'Submitting Goods...' : 'Submit Goods Donation'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
