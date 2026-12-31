import React, { useId, useRef, useState } from 'react';
import { MenuList, Pressable, moveMenuFocus } from '../vendor/jel-ui.js';

// Native popovers keep the menu anchored above the moving page. JEL handles
// menu navigation, while the trigger owns opening and returning focus.
export default function SiteMenu({ label, className = '', triggerClass, triggerLabel, trigger, children }) {
  const id = useId();
  const button = useRef(null);
  const menu = useRef(null);
  const [open, setOpen] = useState(false);
  const close = () => {
    if (menu.current?.matches(':popover-open')) menu.current.hidePopover();
    button.current?.focus({ preventScroll: true });
  };
  const openWithArrow = event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!menu.current.matches(':popover-open')) button.current.click();
    moveMenuFocus(menu.current, event.key === 'ArrowDown' ? 'home' : 'end');
  };
  const onToggle = event => {
    const expanded = event.newState === 'open';
    setOpen(expanded);
    if (expanded && !menu.current.contains(document.activeElement)) {
      const current = menu.current.querySelector('[aria-checked="true"], [aria-current="page"]');
      if (current) current.focus({ preventScroll: true });
      else moveMenuFocus(menu.current, 'home');
    }
  };
  const onKeyDown = event => {
    if (event.key === ' ' && event.target.matches('a[role="menuitem"]')) {
      event.preventDefault();
      event.target.click();
    }
    if (event.key === 'Tab') close();
    if (event.key === 'Escape' || event.key === 'ArrowLeft') {
      event.preventDefault();
      close();
    }
  };
  return <>
    <Pressable ref={button} className={triggerClass} popoverTarget={id} aria-haspopup="menu"
      aria-label={triggerLabel} aria-controls={id} aria-expanded={open} onKeyDown={openWithArrow}>
      {trigger}
    </Pressable>
    <MenuList id={id} ref={menu} popover="auto" aria-label={label} className={`crumb-menu ${className}`}
      onToggle={onToggle} onKeyDown={onKeyDown}
      onFocus={event => event.target.scrollIntoView({ block: 'nearest', inline: 'nearest' })}>
      {children(close)}
    </MenuList>
  </>;
}
