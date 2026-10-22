import { router } from "expo-router";

export const openRecord = (object: string, id: string) => router.push(`/record/${object}/${id}`);
