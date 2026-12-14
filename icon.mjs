import fs from "node:fs";
import { NtExecutable, NtExecutableResource, Resource, Data } from "resedit";
const filename = "dist/Navo.exe";
const exe = NtExecutable.from(fs.readFileSync(filename));
const res = NtExecutableResource.from(exe);
const icons = Data.IconFile.from(fs.readFileSync("Navo.ico")).icons.map(
  (r) => r.data,
);
Resource.IconGroupEntry.replaceIconsForResource(res.entries, 1, 1033, icons);
const ver = Resource.VersionInfo.createEmpty();
ver.setFileVersion(0, 6, 0, 0, 1033);
ver.setProductVersion(0, 6, 0, 0, 1033);
ver.setStringValues(
  { lang: 1033, codepage: 1200 },
  {
    FileDescription: "Navo Studio",
    ProductName: "Navo Studio",
    OriginalFilename: "Navo.exe",
    FileVersion: "0.6.0",
    ProductVersion: "0.6.0",
  },
);
ver.outputToResourceEntries(res.entries);
res.outputResource(exe);
const built = exe.generate();
if (
  !Resource.IconGroupEntry.fromEntries(
    NtExecutableResource.from(NtExecutable.from(built)).entries,
  ).length
)
  throw Error("Icon unavailable");
fs.writeFileSync(filename, Buffer.from(built));
