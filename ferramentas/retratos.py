import glob, os
from PIL import Image
for f in glob.glob('/tmp/ret/*.png'): Image.open(f).convert('RGB').resize((164, 164), Image.LANCZOS).save('retratos/' + os.path.basename(f)[:-4] + '.webp', quality=82, method=6)
