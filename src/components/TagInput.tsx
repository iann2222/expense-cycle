import { useState } from "react";
import { Box, Chip, IconButton, Stack, TextField } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";

export function TagInput({ tags, isMobile, onChange }: {
  tags: string[];
  isMobile: boolean;
  onChange: (tags: string[]) => void;
}) {
  const [tagInput, setTagInput] = useState("");
  function addTagFromInput() {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setTagInput("");
  }

  return (
    <Box>
      <TextField
        label={isMobile ? "標籤（以右側 + 新增）" : "標籤（以 Enter 或右側 + 新增）"}
        value={tagInput}
        onChange={(e) => setTagInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229) {
            e.preventDefault();
            addTagFromInput();
          }
        }}
        fullWidth
        slotProps={{
          input: {
            endAdornment: (
              <IconButton
                size="small"
                onClick={addTagFromInput}
                edge="end"
              >
                <AddIcon fontSize="small" />
              </IconButton>
            ),
          },
        }}
        helperText="例如：必要、娛樂、保險"
      />

      <Stack
        direction="row"
        spacing={1}
        sx={{ mt: 1, flexWrap: "wrap" }}
      >
        {tags.map((t) => (
          <Chip
            key={t}
            label={t}
            onDelete={() =>
              onChange(tags.filter((x) => x !== t))
            }
            sx={{ mb: 1 }}
          />
        ))}
      </Stack>
    </Box>

  );
}
