import { useMemo, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

export type PaginationState<T> = {
  page: number;
  pageCount: number;
  pageItems: T[];
  pageSize: number;
  setPage: Dispatch<SetStateAction<number>>;
  setPageSize: (size: number) => void;
  total: number;
};

export default function usePagination<T>(
  items: readonly T[],
  initialPageSize = 10,
): PaginationState<T> {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, pageCount);

  const pageItems = useMemo(
    () => items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [currentPage, items, pageSize],
  );

  return {
    page: currentPage,
    pageCount,
    pageItems,
    pageSize,
    setPage,
    setPageSize: (size: number) => {
      setPageSize(size);
      setPage(1);
    },
    total: items.length,
  };
}
