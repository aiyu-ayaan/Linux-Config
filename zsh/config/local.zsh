# Machine-specific shortcuts (not portable) — dual-boot shared NTFS drive (nvme1n1p6, 116 GB)
export SHARED_UUID=550E85595197DBEC
_resolve_shared() {
  local mp
  mp=$(findmnt -n -o TARGET -S "UUID=$SHARED_UUID" 2>/dev/null | head -n1)
  echo "${mp:-/media/$USER/$SHARED_UUID}"
}
export SHARED="$(_resolve_shared)"
hash -d shared="$SHARED"                 # cd ~shared   (works like ~ for home)
# `shared` = mount it if needed, then cd into it   (`shared -u` unmounts)
shared() {
  if [[ "$1" == -u ]]; then cd ~ && udisksctl unmount -b "/dev/disk/by-uuid/$SHARED_UUID"; return; fi
  if ! findmnt -n -S "UUID=$SHARED_UUID" >/dev/null 2>&1; then
    udisksctl mount -b "/dev/disk/by-uuid/$SHARED_UUID" >/dev/null || return 1
  fi
  export SHARED="$(_resolve_shared)"
  hash -d shared="$SHARED"
  cd "$SHARED"
}
