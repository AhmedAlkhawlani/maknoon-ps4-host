# يبني الخمسة دفعة واحدة داخل حاوية PS4 Payload SDK:
#   notify-v1.bin … notify-v5.bin
#
# لا يعمل على macOS مباشرة — الـSDK يحتاج gcc وld لإنتاج ELF x86-64.
# شغّله عبر GitHub Action (انظر build-workflow.yml) أو داخل Docker.

PS4SDK  ?= /lib/ps4-payload-sdk/libPS4
CC      ?= gcc
OBJCOPY ?= objcopy

CFLAGS := -I$(PS4SDK)/include -Os -std=c11 -ffunction-sections -fdata-sections \
          -fno-builtin -nostartfiles -nostdlib -Wall -masm=intel -march=btver2 \
          -mtune=btver2 -m64 -mabi=sysv -mcmodel=small -fpie -fPIC

VARIANTS := 1 2 3 4 5
BINS     := $(patsubst %,notify-v%.bin,$(VARIANTS))

all: $(BINS)

notify-v%.o: notify.c icon_png.h
	$(CC) $(CFLAGS) -DVARIANT=$* -c -o $@ $<

# icon_png.h مولَّد من maknoon_icon.png. إن غيّرت الصورة فأعد التوليد:
#   python3 tools/gen_icon_h.py
# (لا نجعله قاعدة تلقائية: بعض الحاويات بلا python3، ونفضّل فشلاً
#  واضحاً على فشل غامض أثناء البناء.)

notify-v%.elf: notify-v%.o $(PS4SDK)/crt0.s $(PS4SDK)/libPS4.a
	$(CC) $(CFLAGS) -T $(PS4SDK)/linker.x -Wl,--gc-sections \
	      -o $@ $(PS4SDK)/crt0.s notify-v$*.o $(PS4SDK)/libPS4.a
	@# crt0.s يُمرَّر أولاً عمداً: linker.x يضع *(.text.start) قبل *(.text)،
	@# وcrt0.s يعرّف _start في .text لا .text.start — فترتيب الربط هو
	@# ما يضمن أن أول بايت في الـbin هو jmp _main (كما في goldhen.bin).

notify-v%.bin: notify-v%.elf
	$(OBJCOPY) -O binary $< $@
	@ls -l $@

clean:
	rm -f *.o *.elf *.bin

.PHONY: all clean
