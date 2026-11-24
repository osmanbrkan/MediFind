
export type ReminderPlan = {
    id: string;
    medicineName: string;
    doseLabel: string;
    times: string[];
  };
  
  export async function getScheduledMedicationReminderPlanIds(): Promise<
    string[]
  > {
    return [];
  }
  
  export async function cancelMedicationReminders(
    _planId: string
  ): Promise<void> {
    return;
  }
  
  export async function scheduleMedicationReminders(
    _plan: ReminderPlan
  ): Promise<boolean> {
    return false;
  }
  