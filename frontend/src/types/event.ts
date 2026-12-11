export type Category = "concert" | "conference" | "sports" | "theatre";
export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}
