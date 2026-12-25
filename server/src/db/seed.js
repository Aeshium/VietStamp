import 'dotenv/config';
import pg from 'pg';
import { getDatabasePoolOptions } from './pool-config.js';

const pool = new pg.Pool(getDatabasePoolOptions());

const destinations = [
  { slug: 'da-lat', name: 'Đà Lạt', province: 'Lâm Đồng', shortDescription: 'Thành phố của rừng thông, hoa và khí hậu se lạnh.', description: 'Đà Lạt là điểm nghỉ dưỡng với đồi thông, hồ nước, kiến trúc cổ và những khu vườn hoa.', bestTime: 'Tháng 11 – Tháng 4', budget: 'Trung bình', duration: '2–3 ngày', mood: 'relax', highlights: { attractions: ['Hồ Xuân Hương', 'Thung lũng Tình Yêu', 'Ga Đà Lạt'], cuisine: ['Bánh căn', 'Bánh ướt lòng gà', 'Atisô'] } },
  { slug: 'phu-quoc', name: 'Phú Quốc', province: 'An Giang', shortDescription: 'Biển đảo nhiệt đới với hoàng hôn rực rỡ.', description: 'Phú Quốc nổi bật với bãi biển, rừng nguyên sinh, làng chài và ẩm thực hải sản.', bestTime: 'Tháng 11 – Tháng 4', budget: 'Trung bình', duration: '3–4 ngày', mood: 'relax', highlights: { attractions: ['Bãi Sao', 'Vườn quốc gia Phú Quốc', 'Dinh Cậu'], cuisine: ['Gỏi cá trích', 'Bún quậy', 'Nhum biển'] } },
  { slug: 'ha-giang', name: 'Hà Giang', province: 'Tuyên Quang', shortDescription: 'Cao nguyên đá và cung đường đèo hùng vĩ.', description: 'Hà Giang đưa du khách qua cao nguyên đá Đồng Văn, núi non, làng bản và cung đường đèo phía Bắc.', bestTime: 'Tháng 9 – Tháng 11', budget: 'Tiết kiệm', duration: '3–5 ngày', mood: 'adventure', highlights: { attractions: ['Cao nguyên đá Đồng Văn', 'Đèo Mã Pí Lèng', 'Cột cờ Lũng Cú'], cuisine: ['Thắng cố', 'Cháo ấu tẩu', 'Bánh tam giác mạch'] } },
  { slug: 'sa-pa', name: 'Sa Pa', province: 'Lào Cai', shortDescription: 'Ruộng bậc thang và bản làng trong sương.', description: 'Sa Pa nổi tiếng với ruộng bậc thang, núi rừng, khí hậu mát và văn hóa các dân tộc.', bestTime: 'Tháng 9 – Tháng 11', budget: 'Trung bình', duration: '2–3 ngày', mood: 'adventure', highlights: { attractions: ['Fansipan', 'Bản Cát Cát', 'Thung lũng Mường Hoa'], cuisine: ['Thắng cố', 'Cá hồi Sa Pa', 'Cơm lam'] } },
  { slug: 'hoi-an', name: 'Hội An', province: 'Đà Nẵng', shortDescription: 'Phố cổ ven sông giữa đèn lồng và di sản.', description: 'Hội An là đô thị cổ với kiến trúc phố cổ, đèn lồng, sông Hoài và ẩm thực đặc sắc.', bestTime: 'Tháng 2 – Tháng 8', budget: 'Trung bình', duration: '2–3 ngày', mood: 'nostalgia', highlights: { attractions: ['Chùa Cầu', 'Nhà cổ Tấn Ký', 'Hội quán Phúc Kiến'], cuisine: ['Cao lầu', 'Mì Quảng', 'Bánh mì Hội An'] } },
  { slug: 'hue', name: 'Huế', province: 'Thành phố Huế', shortDescription: 'Kinh đô cổ với cung đình và sông Hương.', description: 'Huế lưu giữ di sản cung đình, lăng tẩm, chùa chiền và tinh hoa ẩm thực cung đình.', bestTime: 'Tháng 1 – Tháng 8', budget: 'Tiết kiệm', duration: '2–3 ngày', mood: 'nostalgia', highlights: { attractions: ['Đại Nội Huế', 'Lăng Khải Định', 'Chùa Thiên Mụ'], cuisine: ['Bún bò Huế', 'Cơm hến', 'Bánh bèo'] } },
  { slug: 'ha-long', name: 'Hạ Long', province: 'Quảng Ninh', shortDescription: 'Vịnh biển với hàng nghìn đảo đá vôi.', description: 'Vịnh Hạ Long có cảnh quan đảo đá vôi, hang động và hoạt động chèo thuyền kayak.', bestTime: 'Tháng 10 – Tháng 4', budget: 'Trung bình', duration: '2–3 ngày', mood: 'scenic', highlights: { attractions: ['Vịnh Hạ Long', 'Hang Sửng Sốt', 'Đảo Ti Tốp'], cuisine: ['Chả mực Hạ Long', 'Sam biển', 'Ngán biển'] } },
  { slug: 'ninh-binh', name: 'Ninh Bình', province: 'Ninh Bình', shortDescription: 'Đầm nước và núi đá vôi hữu tình.', description: 'Ninh Bình nổi bật với Tràng An, Tam Cốc, hang động, đền chùa và cảnh quan karst.', bestTime: 'Tháng 10 – Tháng 4', budget: 'Tiết kiệm', duration: '2–3 ngày', mood: 'scenic', highlights: { attractions: ['Quần thể danh thắng Tràng An', 'Tam Cốc – Bích Động', 'Cố đô Hoa Lư'], cuisine: ['Thịt dê núi', 'Cơm cháy', 'Miến lươn'] } },
];

const destinationImages = {
  'da-lat': '/images/destinations/da-lat.jpg',
  'phu-quoc': '/images/destinations/phu-quoc.jpg',
  'ha-giang': 'https://upload.wikimedia.org/wikipedia/commons/2/2f/%C4%90%C3%A8o_M%C3%A3_P%C3%AC_L%C3%A8ng.jpg',
  'sa-pa': 'https://upload.wikimedia.org/wikipedia/commons/5/56/Sa_Pa.jpg',
  'hoi-an': '/images/destinations/hoi-an.jpg',
  'hue': '/images/destinations/hue.jpg',
  'ha-long': 'https://upload.wikimedia.org/wikipedia/commons/7/79/Ha_Long_Bay_in_2019.jpg',
  'ninh-binh': 'https://upload.wikimedia.org/wikipedia/commons/0/08/Muaxuantamcoc.jpg',
};

const shuffleOptions = (correct, distractors) => {
  const options = [correct, ...distractors].map((text, i) => ({ text, correct: i === 0 }));
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
};

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const moods = [
      ['relax','Relax','Thư giãn và trải nghiệm yên bình'],
      ['adventure','Adventure','Khám phá và phiêu lưu'],
      ['nostalgia','Nostalgia','Di sản lịch sử và văn hóa'],
      ['scenic','Scenic','Khung cảnh thiên nhiên'],
    ];
    for (const [slug,name,description] of moods) {
      await client.query('INSERT INTO moods(slug,name,description) VALUES ($1,$2,$3) ON CONFLICT (slug) DO NOTHING', [slug,name,description]);
    }
    for (const d of destinations) {
      const { rows:[dest] } = await client.query(`INSERT INTO destinations(slug,name,province,short_description,description,cover_image,best_time,budget,duration,highlights)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (slug) DO UPDATE SET
        name=EXCLUDED.name, province=EXCLUDED.province, short_description=EXCLUDED.short_description,
        description=EXCLUDED.description, cover_image=EXCLUDED.cover_image, best_time=EXCLUDED.best_time,
        budget=EXCLUDED.budget, duration=EXCLUDED.duration, highlights=EXCLUDED.highlights RETURNING id`,
      [d.slug,d.name,d.province,d.shortDescription,d.description,destinationImages[d.slug],d.bestTime,d.budget,d.duration,d.highlights ? { attractions: d.highlights.attractions, cuisine: d.highlights.cuisine } : null]);
      const { rows:[mood] } = await client.query('SELECT id FROM moods WHERE slug=$1', [d.mood]);
      await client.query('INSERT INTO destination_moods(destination_id,mood_id) SELECT $1,$2 WHERE NOT EXISTS (SELECT 1 FROM destination_moods WHERE destination_id=$1 AND mood_id=$2)', [dest.id,mood.id]);
      const { rows:[quiz] } = await client.query(`INSERT INTO quizzes(destination_id,title,description,passing_score)
        SELECT $1,$2,$3,70 WHERE NOT EXISTS (SELECT 1 FROM quizzes WHERE destination_id=$1) RETURNING id`, [dest.id, `Khám phá ${d.name}`, `10 câu hỏi nhanh về ${d.name}`]);
      if (!quiz) continue;
      const templates = [
        [`${d.name} thuộc tỉnh/thành nào?`, d.province, ['Hà Nội','Đà Nẵng','TP. Hồ Chí Minh']],
        [`Loại hình cảnh quan nổi bật ở ${d.name} là gì?`, d.mood === 'scenic' ? 'Thiên nhiên' : d.mood === 'nostalgia' ? 'Di sản văn hóa' : d.mood === 'adventure' ? 'Núi rừng và cung đường khám phá' : 'Nghỉ dưỡng thiên nhiên', ['Khu công nghiệp','Đô thị đông đúc','Sa mạc']],
        [`Thời điểm tham quan thường gợi ý cho ${d.name} là gì?`, d.bestTime, ['Tháng 1 – Tháng 2','Tháng 5 – Tháng 6','Suốt cả năm']],
        [`Câu nào mô tả đúng ${d.name}?`, d.shortDescription, ['Thành phố sa mạc','Trung tâm thương mại','Vùng hải đảo nhân tạo']],
        [`Nhu cầu du lịch phù hợp để khám phá ${d.name}?`, d.mood === 'relax' ? 'Nghỉ dưỡng và thư giãn' : d.mood === 'adventure' ? 'Phiêu lưu và khám phá' : d.mood === 'nostalgia' ? 'Tìm hiểu lịch sử và văn hóa' : 'Ngắm cảnh thiên nhiên', ['Mua sắm công nghiệp','Thể thao điện tử','Chứng khoán']],
        [`Ngôn ngữ chính khi du lịch tại ${d.name} là gì?`, 'Tiếng Việt', ['Tiếng Anh','Tiếng Pháp','Tiếng Nhật']],
        [`Để đến ${d.name}, du khách nên chuẩn bị điều gì?`, 'Kế hoạch và trang phục phù hợp thời tiết', ['Không cần chuẩn bị','Chỉ mang quần áo đen','Không tra cứu thời tiết']],
        [`Quãng thời gian gợi ý khám phá ${d.name} là?`, d.duration, ['1 giờ','1 tháng','6 tháng']],
        [`Tính chất du lịch chính nên ưu tiên ở ${d.name} là?`, d.mood === 'nostalgia' ? 'Văn hóa, di sản' : d.mood === 'adventure' ? 'Khám phá, trải nghiệm' : d.mood === 'scenic' ? 'Cảnh quan, thiên nhiên' : 'Thư giãn, nghỉ dưỡng', ['Mua sắm đại trà','Công nghệ','Tài chính']],
        [`${d.name} thuộc quốc gia nào?`, 'Việt Nam', ['Thái Lan','Malaysia','Indonesia']],
      ];
      for (let i=0;i<templates.length;i++) {
        const [question,correct,distractors] = templates[i];
        const { rows:[q] } = await client.query('INSERT INTO quiz_questions(quiz_id,question,explanation,order_index) VALUES ($1,$2,$3,$4) RETURNING id', [quiz.id,question,`Thông tin tham khảo dành cho ${d.name}.`,i+1]);
        const options = shuffleOptions(correct,distractors);
        for (let oi=0;oi<options.length;oi++) await client.query('INSERT INTO quiz_options(question_id,option_text,order_index,is_correct) VALUES ($1,$2,$3,$4)', [q.id,options[oi].text,oi+1,options[oi].correct]);
      }
    }
    const achievements = [
      ['beginner-traveler','Beginner Traveler','Earn 2 stamps','seed'],
      ['explorer','Explorer','Earn 5 stamps','seed'],
      ['vietnam-ambassador','Vietnam Ambassador','Collect all 8 stamps','seed'],
      ['mood-explorer','Mood Explorer','Collect a stamp from each mood','seed'],
      ['perfect-traveler','Perfect Traveler','Complete all 8 destinations','seed'],
    ];
    for (const [code,name,description,icon] of achievements) await client.query('INSERT INTO achievements(code,name,description,icon) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [code,name,description,icon]);
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      throw new AggregateError([error, rollbackError], 'Seed failed and rollback also failed.');
    }
    throw error;
  } finally {
    client.release();
  }
  console.log('Seed completed.');
}

seed().then(() => pool.end()).catch(async (error) => { console.error(error); await pool.end(); process.exit(1); });
