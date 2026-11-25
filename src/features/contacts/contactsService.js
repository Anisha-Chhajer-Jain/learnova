import * as Contacts from "expo-contacts";

export async function fetchDeviceContacts() {
  const permission = await Contacts.requestPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      permission.canAskAgain
        ? "Contacts permission is needed to view your Study Buddies from your address book."
        : "Contacts access is blocked. Enable it in device settings if you want to use Study Buddies.",
    );
  }

  const result = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
    sort: Contacts.SortTypes.FirstName,
    pageSize: 1000,
  });

  return (result.data || []).filter(
    (contact) => contact.name && (contact.phoneNumbers?.length || contact.emails?.length),
  );
}
