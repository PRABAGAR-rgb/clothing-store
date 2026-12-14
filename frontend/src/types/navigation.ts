export interface NavItem {
  label: string;
  to: string;
  badge?: string;
}

export interface FooterLinkGroup {
  heading: string;
  links: NavItem[];
}
