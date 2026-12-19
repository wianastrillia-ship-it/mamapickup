export type Partner = {
  name: string;
  vehicle: string;
  plate: string;
  verifiedLabel: string;
};

export type TripStatus = "picked_up" | "on_the_way" | "arrived" | "handed_over";

export type TripStep = {
  status: TripStatus;
  label: string;
  done: boolean;
};

export type Trip = {
  childName: string;
  school: string;
  destination: string;
  partner: Partner;
  steps: TripStep[];
  handoverCode: string;
};

export const SAMPLE_TRIP: Trip = {
  childName: "Sample child",
  school: "Sample School",
  destination: "Home (sample)",
  partner: {
    name: "Maya Lestari",
    vehicle: "Sample scooter",
    plate: "B 4821 XYZ",
    verifiedLabel: "Sample data",
  },
  steps: [
    { status: "picked_up", label: "Picked up from school", done: true },
    { status: "on_the_way", label: "On the way", done: true },
    { status: "arrived", label: "Arrived at home", done: false },
    { status: "handed_over", label: "Handed over", done: false },
  ],
  handoverCode: "4821",
};