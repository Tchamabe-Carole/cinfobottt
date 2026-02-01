import React from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Phone, Mail } from 'lucide-react';

interface EmergencyAlertProps {
  onClose: () => void;
  contactEmail: string;
  contactPhone: string;
}

const EmergencyAlert: React.FC<EmergencyAlertProps> = ({ 
  onClose, 
  contactEmail = "cmartine104@gmail.com",
  contactPhone = "+237653922517" 
}) => {
  const [emailStatus, setEmailStatus] = React.useState<string | null>(null);
  const handleCall = () => {
    // Use tel: protocol to initiate a phone call
    window.location.href = `tel:${contactPhone}`;
    console.log(`Calling emergency number: ${contactPhone}`);
  };

  const handleEmail = async () => {
    setEmailStatus("Sending...");
    try {
      const res = await fetch('http://localhost:5000/api/emergency/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: 'cmartine104@gmail.com', subject: 'Emergency Alert', body: 'Emergency assistance needed at the building.' })
      });
      if (res.ok) {
        setEmailStatus("Email sent successfully!");
      } else {
        setEmailStatus("Failed to send email.");
      }
    } catch (err) {
      setEmailStatus("Failed to send email.");
    }
    // Optionally, still open the user's email client as a fallback
    window.location.href = `mailto:cmartine104@gmail.com?subject=Emergency%20Alert&body=Emergency%20assistance%20needed%20at%20the%20building.`;
    console.log(`Sending emergency email to: cmartine104@gmail.com`);
  };

  return (
    <AlertDialog open={true} onOpenChange={onClose}>
      <AlertDialogContent className="border-red-500 border-2">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-red-600 text-2xl flex items-center gap-2">
            <span className="animate-pulse">⚠️</span> Emergency Alert
          </AlertDialogTitle>
          <AlertDialogDescription className="text-base">
            Emergency assistance has been requested. Please choose how you would like to contact emergency services:
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-3 py-4">
          <div className="flex flex-col space-y-3">
            <div className="flex items-center p-3 bg-red-50 rounded-md border border-red-200">
              <div>
                <h3 className="font-medium">Emergency Phone</h3>
                <p className="text-sm text-gray-500">{contactPhone}</p>
                <p className="text-xs text-gray-400">Call this number for urgent emergencies.</p>
              </div>
            </div>
            <div className="flex justify-between items-center p-3 bg-blue-50 rounded-md border border-blue-200">
              <div>
                <h3 className="font-medium">Emergency Email</h3>
                <p className="text-sm text-gray-500">{contactEmail}</p>
              </div>
              <Button variant="default" onClick={handleEmail} className="gap-2 bg-blue-600 hover:bg-blue-700">
                <Mail size={16} /> Send Email
              </Button>
              {emailStatus && <div className="text-xs mt-2 text-blue-700">{emailStatus}</div>}
            </div>
          </div>
        </div>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default EmergencyAlert;
