import { expect, it } from "vitest";
import {
  localFileName,
  localFileUri,
  normalizeLocalFilePath,
} from "./local-file";

it("round trips Windows drive paths through file URLs", () => {
  const path = normalizeLocalFilePath("C:\\My Files\\a #%.pdf");
  expect(path).toBe("C:/My Files/a #%.pdf");
  expect(localFileName(path!)).toBe("a #%.pdf");
  const uri = localFileUri(path!);
  expect(uri).toBe("file:///C:/My%20Files/a%20%23%25.pdf");
  expect(normalizeLocalFilePath(uri!)).toBe(path);
});

it("keeps Unix paths and rejects relative and network paths", () => {
  expect(localFileUri("/tmp/a b")).toBe("file:///tmp/a%20b");
  for (const path of ["C:relative", "//server/share", "file://server/share"])
    expect(normalizeLocalFilePath(path)).toBeNull();
});
