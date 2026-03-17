import {  useQuery } from "@tanstack/react-query";
import { viewVacancy } from "./caretaker.service";


export const useVacancy = () => {
  return useQuery({
    queryKey: ["vacancies"],
    queryFn: viewVacancy,
  });
};

