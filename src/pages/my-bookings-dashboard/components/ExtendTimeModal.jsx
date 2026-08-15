import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import { calculateParkingPrice } from '../../../utils/pricing';

const getNewEndDateTime = (booking, endTime) => {
  const originalEnd = new Date(booking.endTime);
  const [hours, minutes] = endTime.split(':').map(Number);
  const newEnd = new Date(originalEnd);
  newEnd.setHours(hours, minutes, 0, 0);

  // A time earlier than the current end means the extension crosses midnight.
  if (newEnd <= originalEnd) {
    newEnd.setDate(newEnd.getDate() + 1);
  }

  return newEnd;
};

const getExtensionPricing = (booking, newEnd) => {
  const originalEnd = new Date(booking.endTime);
  const extensionMinutes = Math.round((newEnd - originalEnd) / (1000 * 60));

  return calculateParkingPrice({
    vehicleType: booking.actualVehicleType || booking.vehicleCategory || booking.vehicleType,
    hourlyRate: booking.pricing?.baseRate,
    durationInMinutes: extensionMinutes,
    startDateTime: originalEnd,
    applyDiscounts: false
  });
};

const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours && remainingMinutes) return `${hours}h ${remainingMinutes}m`;
  if (hours) return `${hours}h`;
  return `${remainingMinutes}m`;
};

const ExtendTimeModal = ({ isOpen, onClose, booking, onSave }) => {
  const [newEndTime, setNewEndTime] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    if (booking && isOpen) {
      const currentEndTime = new Date(booking.endTime);
      const timeString = currentEndTime.toTimeString().slice(0, 5); // HH:MM format
      setNewEndTime(timeString);
    }
  }, [booking, isOpen]);

  const handleSave = async () => {
    if (!newEndTime || !booking) return;

    setIsLoading(true);

    try {
      const originalStart = new Date(booking.startTime);
      const originalEnd = new Date(booking.endTime);
      const newEnd = getNewEndDateTime(booking, newEndTime);

      // Calculate durations
      const originalDuration = Math.round((originalEnd - originalStart) / (1000 * 60)); // minutes
      const newDuration = Math.round((newEnd - originalStart) / (1000 * 60)); // minutes
      const extensionTime = newDuration - originalDuration;

      if (extensionTime <= 0) {
        alert('New end time must be later than current end time');
        return;
      }

      const pricingInfo = getExtensionPricing(booking, newEnd);

      const updatedBooking = {
        ...booking,
        endTime: newEnd.toISOString(),
        duration: formatDuration(newDuration),
        originalDuration: formatDuration(originalDuration),
        extensionTime: formatDuration(extensionTime),
        totalDuration: formatDuration(newDuration),
        totalAmount: Number((Number(booking.totalAmount || 0) + pricingInfo.totalCost).toFixed(2)),
        extensionCost: pricingInfo.totalCost,
        pricing: {
          ...(booking.pricing || {}),
          actualMinutes: newDuration,
          totalCost: Number((Number(booking.totalAmount || 0) + pricingInfo.totalCost).toFixed(2)),
          total: Number((Number(booking.totalAmount || 0) + pricingInfo.totalCost).toFixed(2))
        },
        isExtended: true,
        extensionHistory: [
          ...(booking.extensionHistory || []),
          {
            originalEndTime: booking.endTime,
            newEndTime: newEnd.toISOString(),
            extensionMinutes: extensionTime,
            extensionCost: pricingInfo.totalCost,
            pricingBreakdown: pricingInfo,
            extendedAt: new Date().toISOString()
          }
        ]
      };

      await onSave(updatedBooking);
      onClose();
    } catch (error) {
      console.error('Error extending booking:', error);
      alert('Failed to extend booking. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !booking) return null;

  const originalEndTime = new Date(booking.endTime);
  const currentTimeString = originalEndTime.toTimeString().slice(0, 5);
  const previewEndTime = newEndTime ? getNewEndDateTime(booking, newEndTime) : null;
  const isValidExtension = previewEndTime && previewEndTime > originalEndTime;
  const previewExtensionMinutes = isValidExtension
    ? Math.round((previewEndTime - originalEndTime) / (1000 * 60))
    : 0;
  const previewTotalMinutes = isValidExtension
    ? Math.round((previewEndTime - new Date(booking.startTime)) / (1000 * 60))
    : 0;
  const previewPricing = isValidExtension
    ? getExtensionPricing(booking, previewEndTime)
    : null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl shadow-2xl max-w-md w-full mx-4 max-h-[90vh] flex flex-col">
        {/* Fixed Header */}
        <div className="flex-shrink-0 p-6 pb-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-foreground">Extend Booking Time</h3>
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              <Icon name="X" size={20} className="text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6">

        {/* Booking Details */}
        <div className="bg-muted/20 rounded-lg p-4 mb-6">
          <h4 className="font-medium text-foreground mb-3">Current Booking</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Location:</span>
              <span className="text-foreground font-medium">{booking.slotLocation}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vehicle:</span>
              <span className="text-foreground font-medium">{booking.vehicleType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Start Time:</span>
              <span className="text-foreground font-medium">
                {new Date(booking.startTime).toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current End Time:</span>
              <span className="text-foreground font-medium">
                {originalEndTime.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                })}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Current Duration:</span>
              <span className="text-foreground font-medium">{booking.duration}</span>
            </div>
          </div>
        </div>

        {/* Time Extension */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              New End Time
            </label>
            <input
              type="time"
              value={newEndTime}
              onChange={(e) => setNewEndTime(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              min={currentTimeString}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Select a time after {originalEndTime.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
              })}
            </p>
          </div>

          {/* Extension Preview */}
          {isValidExtension && (
            <div className="space-y-3">
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
                <h5 className="font-medium text-primary mb-2">Extension Summary</h5>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Original Duration:</span>
                    <span className="text-foreground">{booking.duration}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Extension Time:</span>
                    <span className="text-primary font-medium">
                      +{formatDuration(previewExtensionMinutes)}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-foreground">Total Duration:</span>
                    <span className="text-primary">
                      {formatDuration(previewTotalMinutes)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Pricing Breakdown */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <h5 className="font-medium text-green-800 mb-2 flex items-center gap-2">
                  <Icon name="DollarSign" size={16} className="text-green-600" />
                  Extension Pricing
                </h5>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-green-700">Hourly rate:</span>
                    <span className="text-green-800 text-xs">
                      ₹{(previewPricing.baseRate / 60).toFixed(2)}/min
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">
                      Extension ({previewExtensionMinutes} min{previewPricing.timeMultiplier !== 1 ? `, ${previewPricing.timeMultiplier}x time rate` : ''}):
                    </span>
                    <span className="text-green-800">₹{previewPricing.baseCost.toFixed(2)}</span>
                  </div>
                  {previewPricing.timeAdjustedCost !== previewPricing.baseCost && (
                    <div className="flex justify-between">
                      <span className="text-green-700">Time adjustment:</span>
                      <span className="text-green-800">
                        ₹{(previewPricing.timeAdjustedCost - previewPricing.baseCost).toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-green-700">Service Fee (5%):</span>
                    <span className="text-green-800">₹{previewPricing.serviceFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-green-700">GST (18%):</span>
                    <span className="text-green-800">₹{previewPricing.taxes.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-medium pt-1 border-t border-green-300">
                    <span className="text-green-800">Extension Cost:</span>
                    <span className="text-green-900 text-base">₹{previewPricing.totalCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-green-800">New Total Amount:</span>
                    <span className="text-green-900 text-base">
                      ₹{(Number(booking.totalAmount || 0) + previewPricing.totalCost).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        </div>

        {/* Fixed Actions at Bottom */}
        <div className="flex-shrink-0 p-6 pt-4 border-t border-border">
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              className="flex-1"
              disabled={!isValidExtension || isLoading}
              iconName={isLoading ? "Loader2" : "Clock"}
              iconPosition="left"
            >
              {isLoading ? 'Saving...' : 'Save Extension'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExtendTimeModal;