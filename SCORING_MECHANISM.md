# Maze Hunter - Cơ Chế Tính Điểm

Tài liệu này mô tả cách Maze Hunter tính điểm trong một lượt chơi.

## 1. Tổng Quan

Điểm số của người chơi được tích lũy trong suốt session chơi. Game hiện có 3 nguồn điểm chính:

| Nguồn điểm | Giá trị |
| --- | --- |
| Hoàn thành round | Phụ thuộc vào số round và thời gian đã chơi |
| Vô hiệu hóa enemy bằng Power Crystal | `+500` điểm mỗi enemy |
| Nhặt Bomb Pickup khi đã đầy bomb | `+200` điểm mỗi lần |

Công thức tổng quát:

```text
Final Score =
  tổng điểm hoàn thành round
+ tổng điểm vô hiệu hóa enemy
+ tổng điểm đổi Bomb Pickup dư
```

Hiện tại game không trừ điểm khi người chơi mất mạng, đặt bomb, hết thời gian hoặc bị enemy bắt. Các sự kiện này ảnh hưởng đến khả năng sống sót và tiến round, nhưng không trực tiếp làm giảm score.

---

## 2. Điểm Khi Hoàn Thành Round

Khi người chơi đi đến ô `EXIT`, round hiện tại được xem là hoàn thành. Game sẽ cộng điểm thưởng dựa trên:

- Số round hiện tại.
- Thời gian tối đa của round.
- Thời gian người chơi đã dùng để hoàn thành round.

Công thức trong code:

```ts
timeLimitSeconds = Math.floor(getWaveTimeLimit(wave) / 1000);
elapsedSeconds = Math.floor(timeElapsedMs / 1000);
maxRoundScore = wave * 100 + timeLimitSeconds * 10;
timePenalty = elapsedSeconds * 10;

scoreBonus = Math.max(0, maxRoundScore - timePenalty);
```

Diễn giải:

```text
Điểm tối đa của round =
  round hiện tại * 100
+ giới hạn thời gian của round tính bằng giây * 10

Điểm phạt thời gian =
  số giây đã chơi trong round * 10

Điểm thưởng nhận được =
  max(0, điểm tối đa của round - điểm phạt thời gian)
```

Trong đó:

- `wave` là round hiện tại.
- `timeElapsedMs` là thời gian đã chơi trong round hiện tại, tính bằng mili-giây.
- `getWaveTimeLimit(wave)` là giới hạn thời gian của round.
- Mỗi giây chơi thêm sẽ làm điểm thưởng round giảm `10` điểm.

### Ví Dụ

| Round | Giới hạn | Thời gian đã chơi | Cách tính | Điểm nhận được |
| --- | ---: | ---: | --- | ---: |
| Round 1 | 90 giây | 20 giây | `(1 * 100 + 90 * 10) - 20 * 10` | `800` |
| Round 1 | 90 giây | 60 giây | `(1 * 100 + 90 * 10) - 60 * 10` | `400` |
| Round 2 | 75 giây | 30 giây | `(2 * 100 + 75 * 10) - 30 * 10` | `650` |
| Round 3 | 60 giây | 45 giây | `(3 * 100 + 60 * 10) - 45 * 10` | `450` |

### Ý Nghĩa Gameplay

Cơ chế này khuyến khích người chơi:

- Hoàn thành round nhanh hơn.
- Tối ưu đường đi đến `EXIT`.
- Dùng Wall Bomb hợp lý để rút ngắn lộ trình.
- Chấp nhận rủi ro khi cần thiết để tiết kiệm thời gian.

Round càng cao thì điểm nền càng lớn, vì vậy việc sống sót lâu và tiến sâu qua nhiều round sẽ tạo lợi thế điểm số rõ rệt.

---

## 3. Điểm Khi Vô Hiệu Hóa Enemy

Khi người chơi đang có hiệu ứng `Power Crystal`, va chạm với enemy sẽ không làm mất mạng. Thay vào đó, enemy bị vô hiệu hóa và được đưa lại về vị trí khác.

Mỗi enemy bị vô hiệu hóa cộng:

```text
+500 điểm
```

Trong code, điểm này được cộng thông qua biến `scoreGained`:

```ts
scoreGained += 500;
```

Nếu nhiều enemy bị vô hiệu hóa trong cùng một lần xử lý va chạm, điểm sẽ được cộng dồn trước khi cập nhật vào score.

Ví dụ:

| Số enemy bị vô hiệu hóa | Điểm nhận được |
| ---: | ---: |
| 1 enemy | `500` |
| 2 enemy | `1000` |
| 3 enemy | `1500` |

### Ý Nghĩa Gameplay

`Power Crystal` biến người chơi từ trạng thái phòng thủ sang tấn công trong thời gian ngắn. Người chơi có thể tận dụng hiệu ứng này để:

- Dọn bớt enemy đang chặn đường.
- Kiếm thêm điểm.
- Thoát khỏi tình huống bị bao vây.
- Chủ động lao vào enemy thay vì né tránh.

Tuy nhiên, hiệu ứng chỉ tồn tại trong thời gian giới hạn, nên người chơi cần canh thời điểm sử dụng hợp lý.

---

## 4. Điểm Khi Nhặt Bomb Pickup Dư

Người chơi có thể nhặt `Bomb Pickup` để tăng số lượng Wall Bombs.

Luật xử lý:

- Nếu player có ít hơn `5` bomb, item sẽ cộng thêm `1` bomb.
- Nếu player đã có đủ `5` bomb, item không bị lãng phí mà được chuyển thành điểm.

Điểm khi đổi Bomb Pickup dư:

```text
+200 điểm
```

Trong code:

```ts
if (player.wallBombs < 5) {
  wallBombs += 1;
} else {
  score += 200;
}
```

### Ý Nghĩa Gameplay

Cơ chế này giúp Bomb Pickup luôn có giá trị:

- Nếu thiếu bomb, người chơi nhận thêm tài nguyên để phá tường.
- Nếu đã đầy bomb, người chơi nhận điểm thưởng.

Điều này khuyến khích người chơi vẫn nhặt item dù kho bomb đã đạt giới hạn.

---

## 5. Các Hành Động Không Cộng Hoặc Trừ Điểm

Một số hành động hoặc sự kiện ảnh hưởng đến gameplay nhưng không trực tiếp thay đổi score:

| Sự kiện | Ảnh hưởng |
| --- | --- |
| Đặt Wall Bomb | Tốn 1 bomb, không trừ điểm |
| Phá tường | Mở đường đi, không cộng điểm trực tiếp |
| Mất mạng | Giảm số lives, không trừ điểm |
| Hết thời gian | Gây bất lợi hoặc kết thúc lượt chơi, không trừ điểm trực tiếp |
| Nhặt Power Crystal | Kích hoạt hiệu ứng, không cộng điểm ngay |
| Nhặt Freeze Clock | Kích hoạt hiệu ứng, không cộng điểm ngay |
| Chạm EXIT | Cộng điểm hoàn thành round |

Như vậy, điểm số chủ yếu phản ánh:

- Tốc độ hoàn thành round.
- Khả năng tận dụng Power Crystal.
- Khả năng thu thập item hiệu quả.

---

## 6. Leaderboard

Khi session kết thúc, điểm cuối cùng được gửi đến API lưu điểm và ghi vào SQLite.

Dữ liệu lưu thường gồm:

- Tên người chơi.
- Score cuối cùng.
- Round đã đạt.
- Số lives còn lại.
- Biome.
- Difficulty.
- Outcome.

Leaderboard sắp xếp theo:

```text
score giảm dần,
wave giảm dần,
thời gian tạo tăng dần
```

Điều này có nghĩa là:

- Người có điểm cao hơn xếp trên.
- Nếu cùng điểm, người đạt round cao hơn xếp trên.
- Nếu vẫn bằng nhau, bản ghi cũ hơn được ưu tiên.

---

## 7. Tóm Tắt Nhanh

| Cơ chế | Công thức / Điểm |
| --- | --- |
| Hoàn thành round | `max(0, wave * 100 + timeLimitSeconds * 10 - elapsedSeconds * 10)` |
| Vô hiệu hóa enemy bằng Power Crystal | `+500` mỗi enemy |
| Bomb Pickup khi đã đủ 5 bomb | `+200` |
| Đặt bomb | Không trừ điểm |
| Mất mạng | Không trừ điểm |
| Nhặt Power Crystal / Freeze Clock | Không cộng điểm trực tiếp |

Score cuối cùng là tổng toàn bộ điểm nhận được trong session chơi.
