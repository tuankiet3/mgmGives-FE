import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  EyeOff,
  Gift,
  MapPin,
  Package2,
  Pill,
  QrCode,
  ShieldCheck,
  Shirt,
  Truck,
  User,
  Utensils,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks';
import { type Campaign, getCampaign } from '@/features/campaigns/api';
import {
  cancelVNPayDonation,
  createDonation,
  createVNPayDonation,
  type DonationPayload,
  simulateVNPayCallback,
} from '@/features/donations/api';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { useWebSocket } from '@/shared/hooks';

const QUICK_AMOUNTS = [50000, 100000, 200000, 500000];

export default function CampaignDonationPage() {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useAuthUser();

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'MONEY' | 'GOODS'>('MONEY');

  // Money (VNPay) Form States
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [displayAmount, setDisplayAmount] = useState('');
  const [anonymous, setAnonymous] = useState(false);

  // VNPay QR Code Flow States
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [donationId, setDonationId] = useState<number | null>(null);
  const [isSubmittingVNPay, setIsSubmittingVNPay] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);

  // Goods Form States
  const [goodsDescription, setGoodsDescription] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [goodsAnonymous, setGoodsAnonymous] = useState(false);
  const [isSubmittingGoods, setIsSubmittingGoods] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  // Message & Goods (Option 1) States
  const [message, setMessage] = useState('');
  const [goodsCategory, setGoodsCategory] = useState('FOOD');
  const [deliveryMethod, setDeliveryMethod] = useState('COURIER');

  const handleTabChange = (tab: 'MONEY' | 'GOODS') => {
    setActiveTab(tab);
    setMessage('');
  };

  // Connect WebSocket for real-time update
  useWebSocket((data) => {
    if (donationId && data.donationId === donationId && data.status === 'CONFIRMED') {
      setIsConfirmed(true);
      queryClient.invalidateQueries({ queryKey: ['myDonations'] });
      queryClient.invalidateQueries({ queryKey: ['adminDonations'] });
    }
  });

  useEffect(() => {
    const fetchCampaignData = async () => {
      try {
        setLoading(true);
        const res = await getCampaign(campaignId);
        if (res.success) {
          setCampaign(res.result);
        } else {
          toast.error(res.message || 'Failed to load campaign.');
        }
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

  const formatVND = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(value)
      .replace(/\s₫/, ' VND');
  };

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
    } else {
      const numValue = Number(cleanValue);
      setAmount(numValue);
      setDisplayAmount(new Intl.NumberFormat('vi-VN').format(numValue));
    }
  };

  const handleGenerateQRCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid donation amount');
      return;
    }

    try {
      setIsSubmittingVNPay(true);
      let res = await createVNPayDonation({
        campaignId,
        amount,
        anonymous,
        message: message.trim() || undefined,
      });

      if (typeof res === 'string') {
        try {
          res = JSON.parse(res);
        } catch (e) {
          console.error('Failed to parse VNPay response:', e);
        }
      }

      if (res.success && res.result) {
        setQrCodeUrl(res.result.qrCodeUrl);
        setDonationId(res.result.donationId);
        toast.success('VNPay QR Code generated successfully!');
      } else {
        toast.error(res.message || 'Failed to create donation request.');
      }
    } catch (err) {
      console.error(err);
      const errMsg =
        (err as { message?: string })?.message || 'Something went wrong. Please try again.';
      toast.error(errMsg);
    } finally {
      setIsSubmittingVNPay(false);
    }
  };

  const handleSimulatePayment = async () => {
    if (!donationId) return;
    try {
      setIsSimulating(true);
      let res = await simulateVNPayCallback(donationId);
      if (typeof res === 'string') {
        try {
          res = JSON.parse(res);
        } catch (e) {
          console.error('Failed to parse simulation response:', e);
        }
      }
      if (res.success) {
        setIsConfirmed(true);
        toast.success('Simulated VNPay callback success!');
      } else {
        toast.error(res.message || 'Simulation failed.');
      }
    } catch (err) {
      console.error(err);
      const errMsg = (err as { message?: string })?.message || 'Error during simulation.';
      toast.error(errMsg);
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCancelDonation = async () => {
    if (!donationId) return;
    try {
      setIsCancelling(true);
      let res = await cancelVNPayDonation(donationId);
      if (typeof res === 'string') {
        try {
          res = JSON.parse(res);
        } catch (e) {
          console.error('Failed to parse cancel response:', e);
        }
      }
      if (res.success) {
        toast.info('Donation request cancelled.');
        navigate(`/campaigns/${campaignId}`);
      } else {
        toast.error(res.message || 'Failed to cancel donation.');
      }
    } catch (err) {
      console.error(err);
      const errMsg = (err as { message?: string })?.message || 'Error during cancellation.';
      toast.error(errMsg);
    } finally {
      setIsCancelling(false);
    }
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
        goodsCategory,
        deliveryMethod,
      };

      let res = await createDonation(payload);
      if (typeof res === 'string') {
        try {
          res = JSON.parse(res);
        } catch (e) {
          console.error('Failed to parse goods donation response:', e);
        }
      }
      if (res.success) {
        toast.success(res.message || 'Goods donation submitted successfully!');
        // Redirect to detail page
        navigate(`/campaigns/${campaignId}`);
      } else {
        toast.error(res.message || 'Failed to submit goods donation.');
      }
    } catch (err) {
      console.error(err);
      const errMsg =
        (err as { message?: string })?.message || 'Something went wrong. Please try again.';
      toast.error(errMsg);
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

  const isClosed = campaign.status === 'COMPLETED' || new Date(campaign.endDate) < new Date();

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
      {/* Navigation Header */}
      <div className="flex items-center gap-3">
        <Link
          to={`/campaigns/${campaignId}`}
          className="h-9 w-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <span className="text-xs font-semibold text-gray-400">Back to Campaign Detail</span>
      </div>

      {/* Main Donation Container */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-lg overflow-hidden">
        {/* Campaign Mini Header */}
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
              className="text-[10px] uppercase font-bold bg-blue-50 text-blue-700 border border-blue-100"
              variant="secondary"
            >
              Active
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
                <span className="font-semibold text-gray-700">{formatDate(campaign.endDate)}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        {!qrCodeUrl && (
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
              Donate Money (VNPay)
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
        )}

        {/* Success View */}
        {isConfirmed ? (
          <div className="p-8 text-center space-y-5 animate-fadeIn">
            <div className="h-16 w-16 bg-green-50 rounded-full flex items-center justify-center text-green-600 mx-auto scale-100 animate-pulse border border-green-200">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-gray-900">Payment Successful!</h2>
              <p className="text-sm text-gray-500 max-w-sm mx-auto leading-normal">
                Thank you! Your donation of{' '}
                <span className="font-bold text-gray-900">
                  {amount ? formatVND(amount) : '0 VND'}
                </span>{' '}
                to <span className="font-semibold text-gray-850">"{campaign.title}"</span> has been
                confirmed.
              </p>
            </div>
            <div className="pt-4 border-t border-gray-100 flex gap-3 justify-center">
              <Link to={`/campaigns/${campaignId}`} className="w-full max-w-xs">
                <Button
                  type="button"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer border-none py-2.5 rounded-lg shadow-sm"
                >
                  Return to Campaign
                </Button>
              </Link>
            </div>
          </div>
        ) : activeTab === 'MONEY' ? (
          /* Money Donation Section */
          <div className="p-6 md:p-8 space-y-6">
            {!qrCodeUrl ? (
              <form onSubmit={handleGenerateQRCode} className="space-y-5">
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

                  {/* Quick Pick buttons */}
                  <div className="flex flex-wrap gap-2 mt-2">
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setAmount(amt);
                          setDisplayAmount(new Intl.NumberFormat('vi-VN').format(amt));
                        }}
                        className="px-4 py-2 text-xs font-semibold rounded-lg bg-gray-50 text-gray-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-all border border-gray-200/50 cursor-pointer"
                      >
                        {new Intl.NumberFormat('vi-VN').format(amt)} đ
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dedication Message */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="moneyMessage" className="font-semibold text-gray-700">
                      Leave a dedication (optional)
                    </Label>
                    <span
                      className={`text-[10px] ${message.length > 280 ? 'text-red-500 font-bold' : 'text-gray-400 font-medium'}`}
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

                {/* Anonymous Option */}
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
                    disabled={isSubmittingVNPay || !amount || amount <= 0}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmittingVNPay ? 'Generating Request...' : 'Generate VNPay QR Code'}
                  </Button>
                </div>
              </form>
            ) : (
              /* QR Code Scan and Simulation Section */
              <div className="space-y-6 animate-fadeIn text-center">
                <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100/50 text-left space-y-1">
                  <div className="text-xs text-blue-600 font-bold uppercase">
                    Locked Transaction details
                  </div>
                  <div className="grid grid-cols-2 gap-y-1 text-sm pt-1">
                    <span className="text-gray-500">Amount:</span>
                    <span className="font-bold text-gray-900 text-right">
                      {amount ? formatVND(amount) : ''}
                    </span>
                    <span className="text-gray-500">Identity:</span>
                    <span className="font-semibold text-gray-800 text-right">
                      {anonymous ? (
                        <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                          <EyeOff className="h-3 w-3" /> Anonymous
                        </span>
                      ) : (
                        user?.fullName || 'Me'
                      )}
                    </span>
                  </div>
                </div>

                {/* QR Code Container */}
                <div className="bg-white p-6 border rounded-2xl max-w-sm mx-auto shadow-md space-y-4">
                  <div className="flex items-center justify-center gap-2 text-sm font-bold text-gray-800 border-b pb-3 mb-2">
                    <QrCode className="h-5 w-5 text-blue-600" />
                    Scan QR Code via Mobile Banking
                  </div>
                  <div className="aspect-square bg-gray-50 flex items-center justify-center rounded-xl border border-gray-100 overflow-hidden p-2">
                    <img
                      src={qrCodeUrl}
                      alt="VNPay Payment QR Code"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-xs text-gray-400 leading-normal">
                    This mock QR code links to a simulated VNPay Sandbox gateway. Open your banking
                    app to scan, or use the simulation control below.
                  </p>
                </div>

                {/* Simulation Button */}
                <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-5 text-center space-y-3">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-800 uppercase tracking-wider">
                    <ShieldCheck className="h-4 w-4" />
                    Simulation Center
                  </div>
                  <p className="text-xs text-amber-700 leading-normal">
                    Running in a sandbox environment? Instantly simulate successful scanner response
                    and callback signal without scanning.
                  </p>
                  <Button
                    type="button"
                    onClick={handleSimulatePayment}
                    disabled={isSimulating}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 px-4 rounded-lg text-xs"
                  >
                    {isSimulating
                      ? 'Processing Callback...'
                      : 'Simulate Scan QR Code (Confirm Payment)'}
                  </Button>
                </div>

                {/* Cancel Donation Action */}
                <div className="max-w-sm mx-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelDonation}
                    disabled={isCancelling || isSimulating}
                    className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 flex items-center justify-center gap-2 cursor-pointer font-semibold py-2.5 rounded-lg"
                  >
                    <XCircle className="h-4 w-4" />
                    {isCancelling ? 'Cancelling...' : 'Cancel Donation'}
                  </Button>
                </div>

                <div className="flex justify-center text-xs text-gray-400 items-center gap-2">
                  <span className="h-2 w-2 bg-blue-600 rounded-full animate-ping" />
                  Listening for real-time payment updates...
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Goods Donation Section */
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

            {/* Category Selectable Cards */}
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
                  const isSelected = goodsCategory === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setGoodsCategory(cat.value)}
                      className={`flex flex-col items-center justify-center p-4 rounded-xl border text-center transition-all cursor-pointer group select-none relative ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/10 shadow-sm scale-[1.02]'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/50 hover:scale-[1.01]'
                      }`}
                    >
                      <div
                        className={`p-2.5 rounded-lg border transition-all mb-2.5 ${isSelected ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-50 text-gray-500 border-gray-100 group-hover:bg-white'}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`text-xs font-semibold leading-tight ${isSelected ? 'text-blue-700 font-bold' : 'text-gray-600'}`}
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

            {/* Delivery Method Selectable Cards */}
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
                        className={`p-3 rounded-xl border transition-all shrink-0 ${isSelected ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-50 text-gray-500 border-gray-100 group-hover:bg-white'}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="space-y-1 pr-6">
                        <div
                          className={`text-sm font-bold leading-tight ${isSelected ? 'text-blue-700' : 'text-gray-800'}`}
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

            {/* Dedication Message */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="goodsMessage" className="font-semibold text-gray-700">
                  Leave a dedication (optional)
                </Label>
                <span
                  className={`text-[10px] ${message.length > 280 ? 'text-red-500 font-bold' : 'text-gray-400 font-medium'}`}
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

            {/* Anonymous Option */}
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
