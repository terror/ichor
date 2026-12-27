import {
  Content,
  Item,
  Portal,
  Root,
  Trigger,
} from '@radix-ui/react-dropdown-menu';

type Entry = { name: string; text: string };

export function Menu({
  items,
  label,
  onSelect,
}: {
  items: Entry[];
  label: string;
  onSelect: (name: string) => void;
}) {
  return (
    <Root modal={false}>
      <Trigger className='button button-plain group'>
        {label}
        <svg
          aria-hidden='true'
          className='text-haze size-3 shrink-0 transition-transform group-data-[state=open]:rotate-180'
          fill='none'
          stroke='currentColor'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='1.75'
          viewBox='0 0 12 12'
        >
          <path d='M2.5 4.5 6 8l3.5-3.5' />
        </svg>
      </Trigger>
      <Portal>
        <Content
          align='start'
          className='bg-raised border-edge text-cream z-50 max-h-[min(480px,var(--radix-dropdown-menu-content-available-height))] w-[min(340px,calc(100vw-24px))] overflow-y-auto rounded-[10px] border p-1.5 shadow-[0_12px_32px_#00000066]'
          collisionPadding={12}
          sideOffset={6}
        >
          {items.map(({ name, text }) => (
            <Item
              key={name}
              className='data-[highlighted]:bg-line cursor-pointer rounded-[6px] px-3 py-2 outline-none select-none'
              onSelect={() => onSelect(name)}
            >
              <span className='block text-[15px] font-semibold'>{name}</span>
              <span className='text-haze block text-[14px]'>{text}</span>
            </Item>
          ))}
        </Content>
      </Portal>
    </Root>
  );
}
