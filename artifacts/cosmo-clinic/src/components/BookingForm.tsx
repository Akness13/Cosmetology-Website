import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useTranslation } from "../hooks/useTranslation";
import { useCreateAppointment } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "./ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { CalendarIcon, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Calendar } from "./ui/calendar";
import { format } from "date-fns";
import { cn } from "../lib/utils";

const formSchema = z.object({
  name: z.string().min(2, "Name is too short"),
  phone: z.string().min(5, "Phone is required"),
  email: z.string().email("Invalid email"),
  service: z.string().min(1, "Please select a service"),
  preferredDate: z.date().optional(),
  message: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function BookingForm({ onSuccess }: { onSuccess?: () => void }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      service: "",
      message: "",
    },
  });

  const createAppointment = useCreateAppointment();

  const onSubmit = (data: FormValues) => {
    createAppointment.mutate(
      {
        data: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          service: data.service,
          preferredDate: data.preferredDate ? data.preferredDate.toISOString() : undefined,
          message: data.message,
        },
      },
      {
        onSuccess: () => {
          toast({
            title: t("common.success"),
            description: t("common.bookingSuccess"),
          });
          form.reset();
          onSuccess?.();
        },
        onError: () => {
          toast({
            title: t("common.error"),
            description: t("common.bookingError"),
            variant: "destructive",
          });
        },
      }
    );
  };

  const services = [
    { id: "botox", name: t("services.items.0.name") },
    { id: "fillers", name: t("services.items.1.name") },
    { id: "laser", name: t("services.items.2.name") },
    { id: "mesotherapy", name: t("services.items.3.name") },
    { id: "biorevitalization", name: t("services.items.4.name") },
    { id: "prp", name: t("services.items.5.name") },
    { id: "peels", name: t("services.items.6.name") },
    { id: "lashes", name: t("services.items.7.name") },
  ];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("common.name")}</FormLabel>
                <FormControl>
                  <Input placeholder="Anna Anna" {...field} data-testid="input-name" className="bg-background/50 border-muted" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("common.phone")}</FormLabel>
                <FormControl>
                  <Input placeholder="+7 (999) 000-00-00" {...field} data-testid="input-phone" className="bg-background/50 border-muted" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("common.email")}</FormLabel>
              <FormControl>
                <Input placeholder="anna@example.com" type="email" {...field} data-testid="input-email" className="bg-background/50 border-muted" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="service"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t("common.service")}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-service" className="bg-background/50 border-muted">
                      <SelectValue placeholder={t("common.selectService")} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="preferredDate"
            render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel className="mt-1">{t("common.preferredDate")}</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant={"outline"}
                        className={cn(
                          "w-full pl-3 text-left font-normal bg-background/50 border-muted",
                          !field.value && "text-muted-foreground"
                        )}
                        data-testid="button-date"
                      >
                        {field.value ? (
                          format(field.value, "PPP")
                        ) : (
                          <span>{t("common.preferredDate")}</span>
                        )}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={field.value}
                      onSelect={field.onChange}
                      disabled={(date) =>
                        date < new Date(new Date().setHours(0, 0, 0, 0))
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("common.message")}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="..."
                  className="resize-none bg-background/50 border-muted min-h-[100px]"
                  {...field}
                  data-testid="input-message"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button 
          type="submit" 
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-6"
          disabled={createAppointment.isPending}
          data-testid="button-submit-booking"
        >
          {createAppointment.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          {t("common.submit")}
        </Button>
      </form>
    </Form>
  );
}
