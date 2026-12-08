import { Button, Dropdown, Label } from '@heroui/react';
import { EllipsisVerticalIcon } from '@heroicons/react/24/outline';
import type { Key, ReactNode } from 'react';

export interface RowAction {
  id: string;
  label: string;
  icon?: ReactNode;
  variant?: 'danger';
}

interface RowActionsMenuProps {
  triggerLabel: string;
  actions: RowAction[];
  onAction: (id: string) => void;
}

export function RowActionsMenu({ triggerLabel, actions, onAction }: RowActionsMenuProps) {
  return (
    <Dropdown>
      <Button variant="ghost" size="sm" aria-label={triggerLabel}>
        <EllipsisVerticalIcon className="size-4" aria-hidden="true" />
      </Button>
      <Dropdown.Popover>
        <Dropdown.Menu onAction={(key: Key) => onAction(key as string)}>
          {actions.map((action) => (
            <Dropdown.Item
              key={action.id}
              id={action.id}
              textValue={action.label}
              variant={action.variant}
            >
              {action.icon}
              <Label>{action.label}</Label>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
