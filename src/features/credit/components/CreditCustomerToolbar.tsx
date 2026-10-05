import * as React from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreditFilter, CreditCustomerStatus, CreditCustomerType } from "@/types/credit";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface CreditCustomerToolbarProps {
  filter: CreditFilter;
  onFilterChange: (filter: Partial<CreditFilter>) => void;
}

export function CreditCustomerToolbar({ filter, onFilterChange }: CreditCustomerToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 items-center bg-card p-3 rounded-lg border border-border">
      <div className="relative flex-1 w-full">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, code or phone..."
          className="pl-9 bg-background"
          value={filter.search || ""}
          onChange={(e) => onFilterChange({ search: e.target.value })}
        />
      </div>

      <div className="flex items-center gap-3 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
        <Select
          value={filter.status || "ALL"}
          onValueChange={(val) => onFilterChange({ status: val as CreditCustomerStatus | "ALL" })}
        >
          <SelectTrigger className="w-[130px] bg-background shrink-0">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Status</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="SUSPENDED">Suspended</SelectItem>
            <SelectItem value="CLOSED">Closed</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filter.customerType || "ALL"}
          onValueChange={(val) => onFilterChange({ customerType: val as CreditCustomerType | "ALL" })}
        >
          <SelectTrigger className="w-[140px] bg-background shrink-0">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Types</SelectItem>
            <SelectItem value="BUSINESS">Business</SelectItem>
            <SelectItem value="FLEET">Fleet</SelectItem>
            <SelectItem value="INDIVIDUAL">Individual</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2 px-2 shrink-0">
          <Switch
            id="outstanding-only"
            checked={filter.hasOutstanding || false}
            onCheckedChange={(checked) => onFilterChange({ hasOutstanding: checked })}
          />
          <Label htmlFor="outstanding-only" className="text-sm whitespace-nowrap cursor-pointer">
            With Balances
          </Label>
        </div>
      </div>
    </div>
  );
}
