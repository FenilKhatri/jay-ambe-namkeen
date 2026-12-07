// No address field in settings yet; the business confirmed Himmatnagar.
export const STORE_LOCATION = 'Himmatnagar, Gujarat';

export const whatsappHref = (n: string) => `https://wa.me/91${n}`;

export const prettyPhone = (n: string) => `+91 ${n.replace(/(\d{5})(\d{5})/, '$1 $2')}`;
