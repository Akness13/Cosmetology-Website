import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { BookingForm } from "./BookingForm";
import { useTranslation } from "../hooks/useTranslation";
import { ReactNode, useState } from "react";

interface BookingModalProps {
  children: ReactNode;
}

export function BookingModal({ children }: BookingModalProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-background border-muted/20 shadow-2xl">
        <DialogHeader className="mb-4">
          <DialogTitle className="text-2xl font-serif text-center font-normal text-foreground">
            {t("contact.formTitle")}
          </DialogTitle>
        </DialogHeader>
        <BookingForm onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
