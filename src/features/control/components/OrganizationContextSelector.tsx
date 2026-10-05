"use client";

import * as React from "react";
import { Building2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Organization } from "@/types/control";

interface OrganizationContextSelectorProps {
  organizations: Organization[];
  selectedOrgId?: string;
  onSelectOrg: (orgId: string) => void;
  className?: string;
  placeholder?: string;
  includeAllOption?: boolean;
}

export function OrganizationContextSelector({
  organizations,
  selectedOrgId = "ALL",
  onSelectOrg,
  className,
  placeholder = "Filter Organization",
  includeAllOption = true,
}: OrganizationContextSelectorProps) {
  return (
    <div className={className}>
      <Select value={selectedOrgId} onValueChange={onSelectOrg}>
        <SelectTrigger className="h-8 text-xs bg-card gap-1.5 font-medium">
          <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {includeAllOption && (
            <SelectItem value="ALL">All Organizations ({organizations.length})</SelectItem>
          )}
          {organizations.map((org) => (
            <SelectItem key={org.id} value={org.id}>
              {org.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
