// Each lesson pairs a decision rule with a question from the bank, or an original check when needed.
const lessons = {
  iam: ['1-10', 'Một nhân viên dùng tài khoản công ty để đăng nhập và chỉ được mở thư mục S3 của mình.',
    'Tách hai việc: hệ thống nào xác thực danh tính, và chính sách nào giới hạn quyền trên từng đường dẫn?',
    'Dùng liên kết danh tính (federation) để nhận thông tin xác thực tạm thời qua AWS STS. Gắn quyền cần thiết vào IAM role, giới hạn hành động và phạm vi tài nguyên bằng policy.',
    'SSO giải quyết việc đăng nhập. Để người dùng chỉ thấy dữ liệu được phép, kiểm tra thêm Action, Resource và điều kiện của policy.'],
  sqs: ['1-19', 'Bộ phận phát triển và vận hành đều cần xử lý cùng một thông báo khi tệp S3 thay đổi.',
    'Hai nhóm đang chia nhau xử lý một công việc, hay mỗi nhóm cần nhận một bản sao của sự kiện?',
    'Dùng SQS để giữ việc cho consumer xử lý theo tốc độ của nó. Nếu nhiều nhóm đều cần một bản sao, dùng SNS phát sự kiện đến một hàng đợi SQS riêng cho mỗi nhóm.',
    'Một hàng đợi dùng chung phù hợp khi các worker chia việc. Muốn hai nhóm xử lý độc lập, cần fan-out đến hai hàng đợi.'],
  s3: ['1-2', 'Đối tác gửi tệp qua SFTP. Tệp phải được lưu an toàn và tự xóa sau một tháng.',
    'Tìm ba yêu cầu riêng trong đề: giao thức tải lên, lưu trữ mã hóa và thời điểm hết hạn.',
    'Dùng AWS Transfer Family cho điểm nhận SFTP, Amazon S3 để lưu đối tượng với mã hóa, và S3 Lifecycle Expiration để đặt thời điểm hết hạn.',
    'Lifecycle Transition chuyển đối tượng sang lớp lưu trữ khác. Nếu đề yêu cầu xóa, tìm Expiration. Nếu đề yêu cầu ngăn xóa trong thời hạn lưu giữ, xem Object Lock.'],
  ec2: ['1-27', 'Ứng dụng chạy trên EC2 cần bốn máy lúc bình thường và sáu máy lúc cao điểm, đồng thời phải chịu được lỗi vùng sẵn sàng.',
    'Phân biệt nhu cầu công suất lúc bình thường, trần công suất và cách bố trí máy giữa các Availability Zone.',
    'Đặt giới hạn tối thiểu và tối đa trong Auto Scaling group. Phân bố EC2 qua nhiều AZ để giảm phụ thuộc vào một vị trí.',
    'Máy lớn hơn có thể tăng công suất mỗi máy. Yêu cầu chịu lỗi AZ đòi hỏi thay đổi cách bố trí tài nguyên.'],
  vpc: ['1-7', 'Máy trong mạng riêng cần kết nối IPv6 ra ngoài, chặn kết nối khởi tạo từ Internet và kiểm tra lưu lượng.',
    'Xác định phiên bản IP, hướng khởi tạo kết nối và yêu cầu kiểm tra gói tin.',
    'Dùng egress-only internet gateway cho lưu lượng IPv6 khởi tạo từ VPC. Dùng AWS Network Firewall khi đề yêu cầu kiểm tra và lọc lưu lượng theo luật.',
    'Gateway giải quyết đường đi và hướng khởi tạo kết nối. Chính sách firewall giải quyết điều kiện cho phép hoặc chặn lưu lượng.'],
  rds: ['1-14', 'Database quan hệ cần bản sao đồng bộ ở AZ khác để hỗ trợ chuyển đổi dự phòng.',
    'Đề ưu tiên chuyển đổi dự phòng đồng bộ hay muốn phân tải truy vấn đọc?',
    'Với RDS DB instance cần bản dự phòng đồng bộ, chọn Multi-AZ deployment. Khi mục tiêu chính là tăng khả năng đọc, xem xét read replica.',
    'Standby của Multi-AZ DB instance phục vụ failover. Câu hỏi về read replica kiểm tra yêu cầu phân tải truy vấn đọc.'],
  aurora: ['1-20', 'Truy vấn báo cáo nội bộ cần đi vào nhóm replica nhỏ, còn lưu lượng sản xuất cần nhóm máy mạnh hơn.',
    'Tìm yêu cầu về hai nhóm instance riêng. Một endpoint chung có giữ được sự phân tách đó không?',
    'Dùng Aurora custom endpoint để chỉ định nhóm instance nhận từng kiểu lưu lượng.',
    'Reader endpoint hữu ích cho lưu lượng đọc chung. Custom endpoint phù hợp khi cần chọn một tập replica theo cấu hình hoặc mục đích sử dụng.'],
  dynamodb: ['1-5', 'Luồng sự kiện theo thời gian thực chứa dữ liệu định danh, cần loại thông tin nhạy cảm trước khi lưu vào NoSQL.',
    'Dữ liệu phải được xử lý ở bước nào: trước hay sau thao tác ghi vào database?',
    'Tách ingest, biến đổi và lưu. Dùng Kinesis nhận luồng, Lambda ẩn danh dữ liệu và DynamoDB lưu kết quả.',
    'DynamoDB Streams phát các thay đổi sau khi ghi, phù hợp cho xử lý downstream. Khi đề yêu cầu lọc trước khi lưu, đặt bước xử lý phía trước bảng.'],
  lambda: ['1-5', 'Mỗi lô sự kiện cần chạy đoạn mã ngắn để ẩn danh dữ liệu rồi ghi vào kho đích.',
    'Bước nào là chạy mã biến đổi, bước nào là nhận dữ liệu và bước nào là lưu kết quả?',
    'Dùng Lambda cho bước xử lý theo sự kiện. Dịch vụ nguồn giữ luồng đầu vào, còn kho đích giữ dữ liệu sau xử lý.',
    'Khi đề chuyển sang tác vụ dài hoặc cần mô hình chạy container riêng, xem lại yêu cầu tính toán trước khi chọn Lambda.'],
  cloudfront: ['1-21', 'Ứng dụng có người dùng ở xa origin và cần giảm độ trễ ở bước đăng nhập.',
    'Tìm vị trí có thể thực hiện kiểm tra yêu cầu gần người dùng hơn.',
    'Dùng CloudFront ở lớp edge. Với yêu cầu xử lý xác thực trong luồng request của CloudFront, cân nhắc Lambda@Edge phù hợp với sự kiện trong đề.',
    'Phân phối nội dung và thực thi logic là hai nhiệm vụ. Đọc kỹ phần xác thực để xác định request nào cần xử lý và dữ liệu nào được phép cache.'],
  route53: ['2-6', 'Người dùng ở Nhật phải về một region cụ thể, còn người dùng ở Thụy Điển phải về region khác.',
    'Quy tắc phân tuyến dựa trên quốc gia, độ trễ đo được hay tỷ lệ phần trăm?',
    'Chọn Route 53 Geolocation Routing khi đề yêu cầu tuyến cố định theo vị trí địa lý của người dùng.',
    'Latency routing hướng người dùng theo độ trễ. Weighted routing chia theo trọng số. Hai mục tiêu này khác với ánh xạ theo quốc gia.'],
  elb: ['1-50', 'Ứng dụng web cần hạn chế các nhóm yêu cầu vượt ngưỡng, đồng thời duy trì phục vụ lưu lượng hợp lệ.',
    'Tìm nơi nhận HTTP trước ứng dụng và thành phần có thể áp dụng luật theo tần suất.',
    'Dùng ALB làm điểm vào HTTP và gắn AWS WAF web ACL có rate-based rule để áp dụng chính sách lưu lượng.',
    'ALB phân phối request đến target. AWS WAF bổ sung kiểm soát ở lớp HTTP. Với yêu cầu TCP/UDP, xem lại loại load balancer.'],
  autoscaling: ['1-27', 'Một tầng EC2 cần tăng từ bốn lên sáu máy khi tải tăng và được phân bố qua nhiều AZ.',
    'Tách số máy cần duy trì, trần mở rộng và yêu cầu chịu lỗi AZ.',
    'Dùng Auto Scaling group với min/max phù hợp, đặt trong các subnet của nhiều AZ. Chọn chính sách mở rộng theo tín hiệu tải nếu đề yêu cầu.',
    'Auto Scaling điều chỉnh số máy. Load balancer phân phối lưu lượng cho các máy đang hoạt động.'],
  ebs: ['1-39', 'Máy EC2 cần ổ đĩa để chạy ứng dụng, còn tệp sao lưu cần được lưu trữ lâu với chi phí thấp.',
    'Tách ổ làm việc của ứng dụng và nơi lưu bản sao dài hạn.',
    'Dùng EBS cho block storage của EC2. Nếu đề nói lưu tệp backup và chuyển lớp lưu trữ theo tuổi, xử lý phần đó bằng S3 Lifecycle.',
    'EBS volume, EBS snapshot và đối tượng S3 là ba dạng lưu trữ khác nhau. Xác định đề đang hỏi về dữ liệu đang dùng hay bản sao dài hạn.'],
  efs: ['1-1', 'Nhiều EC2 chạy CMS cần cùng đọc và ghi tệp tải lên trong một hệ thống tệp tương thích POSIX.',
    'Tìm các cụm shared file system, concurrent access và POSIX.',
    'Chọn Amazon EFS khi nhiều máy Linux cần mount hệ thống tệp dùng chung qua NFS.',
    'EBS là block storage. S3 là object storage. Yêu cầu mount hệ thống tệp dùng chung và POSIX hướng đến EFS.'],
  fsx: ['1-17', 'Nhóm dùng chia sẻ tệp kiểu Windows và muốn dùng Active Directory để kiểm soát truy cập.',
    'Nhìn vào giao thức tệp và hệ thống quản lý danh tính mà đề muốn giữ.',
    'Chọn FSx for Windows File Server khi bài toán cần chia sẻ SMB và tích hợp Active Directory.',
    'EFS thường phù hợp cho NFS/Linux. Cụm Windows, SMB và Active Directory là tín hiệu để xem FSx for Windows.'],
  elasticache: ['4-15', 'Trang web chậm vì vừa phân phối nội dung cho nhiều người, vừa lặp lại các truy vấn backend.',
    'Xác định nội dung có thể cache gần người dùng và dữ liệu lặp lại bên trong ứng dụng.',
    'Dùng CloudFront cho cache phía edge và ElastiCache cho lớp cache dữ liệu trong bộ nhớ của ứng dụng.',
    'Cache ứng dụng giảm số lần đọc kho dữ liệu gốc. CDN giảm quãng đường truyền và tải origin cho nội dung phù hợp.'],
  sns: ['1-8', 'Người dùng theo dõi cập nhật và muốn nhận email khi có thay đổi từ một tài khoản họ đã đăng ký.',
    'Thành phần nào phát hiện bản ghi đổi, xử lý sự kiện và phân phối email tới subscriber?',
    'Dùng DynamoDB Streams phát hiện thay đổi, Lambda xử lý và SNS topic để phát thông báo.',
    'Chọn SNS khi muốn đẩy cùng sự kiện đến subscriber. Thêm SQS khi subscriber cần một hàng đợi để xử lý độc lập.'],
  eventbridge: ['1-4', 'Mỗi khi S3 nhận tệp CSV mới, một công việc chuyển đổi sang Parquet phải chạy tự động.',
    'Tìm sự kiện nguồn, điều kiện khớp và đích thực hiện biến đổi.',
    'Dùng quy tắc EventBridge để khớp sự kiện tạo đối tượng. Dùng Glue cho bước ETL và ghi kết quả sang S3.',
    'EventBridge định tuyến sự kiện, Glue chuyển đổi dữ liệu. Không cần tự vận hành máy chủ chỉ để dò tệp mới.'],
  kinesis: ['1-5', 'Sự kiện đến liên tục và cần biến đổi ngay trước khi lưu vào một bảng NoSQL.',
    'Đề cần xử lý từng bước trên luồng, hay chủ yếu giao dữ liệu đến một đích được hỗ trợ?',
    'Cân nhắc Kinesis Data Streams khi ứng dụng cần đọc và xử lý luồng. Trong câu mẫu, Lambda ẩn danh rồi ghi DynamoDB.',
    'Data Firehose phù hợp với bài toán giao luồng tới đích được hỗ trợ. Chọn theo mục tiêu xử lý và hệ tiêu thụ dữ liệu.'],
  apigateway: ['1-11', 'Đợt tăng người dùng sắp tới có thể khiến API gửi quá nhiều yêu cầu xuống backend.',
    'Cần giảm số request đến backend bằng cách giới hạn tốc độ, tái sử dụng kết quả hay cả hai?',
    'Dùng API Gateway throttling cho lưu lượng vượt ngưỡng. Dùng cache cho kết quả có thể dùng lại trong thiết kế API phù hợp.',
    'Cache giảm request lặp lại. Throttling giảm tốc độ gọi. Phải đọc yêu cầu để biết nên dùng tính năng nào hoặc phối hợp cả hai.'],
  ecs: ['1-61', 'Tệp mới trong S3 cần khởi chạy một tác vụ container mà không phải duy trì thêm worker thường trực.',
    'Đề đang cần tăng số bản sao của một dịch vụ chạy liên tục hay chạy một task khi có sự kiện?',
    'Cho EventBridge khớp sự kiện S3 và chạy một ECS task. Fargate là lựa chọn khi cần chạy task mà giảm phần quản lý máy chủ.',
    'ECS service giữ số task theo desired count. RunTask phù hợp khi có một công việc cụ thể cần chạy theo sự kiện.'],
  eks: ['1-40', 'Thông tin cấu hình và thông tin xác thực trong Kubernetes cần được bảo vệ ở lớp lưu trữ của cụm.',
    'Đọc kỹ vị trí dữ liệu cần bảo vệ: secret trong etcd hay giá trị lưu ở một kho ngoài cụm?',
    'Khi đề yêu cầu dùng một khóa AWS KMS để bảo vệ Kubernetes Secrets ở cụm EKS, tìm cấu hình mã hóa ở lớp cụm phù hợp yêu cầu đó.',
    'Bảo vệ Secrets trong etcd và luân chuyển mật khẩu ứng dụng là hai yêu cầu khác nhau. Xác định dữ liệu đang nằm ở đâu trước khi chọn.'],
  ecr: ['3-26', 'Ảnh container đã có trong ECR. Ứng dụng cần tính toán serverless và dung lượng tạm tùy chỉnh.',
    'Phân biệt nơi giữ ảnh container, nơi chạy ảnh và dung lượng tạm của lần chạy.',
    'ECR lưu ảnh. Câu mẫu chọn Lambda hỗ trợ container image và cấu hình ephemeral storage theo yêu cầu.',
    'Có ảnh container trong ECR không quyết định phải chạy bằng ECS hay EKS. Hãy so yêu cầu runtime trước.'],
  kms: ['1-40', 'Đội vận hành cần dùng một khóa AWS KMS cho dữ liệu nhạy cảm lưu trong cụm EKS.',
    'Đề yêu cầu quản lý khóa hay yêu cầu lưu và luân chuyển trực tiếp giá trị bí mật?',
    'Dùng AWS KMS khi đề yêu cầu một khóa mã hóa được quản lý và tích hợp với dịch vụ lưu dữ liệu.',
    'KMS quản lý khóa. Secrets Manager quản lý giá trị như mật khẩu hoặc API key. Hai dịch vụ có thể được dùng cùng nhau.'],
  secrets: ['2-29', 'Ứng dụng cần luôn dùng thông tin kết nối RDS mới nhất sau khi mật khẩu được đổi tự động.',
    'Tìm cả yêu cầu luân chuyển và yêu cầu đọc giá trị mới từ ứng dụng.',
    'Lưu secret trong Secrets Manager, cấu hình rotation phù hợp, cho ứng dụng quyền đọc secret và lấy phiên bản hiện hành.',
    'Mã hóa giá trị giúp bảo vệ lúc lưu. Rotation còn phải cập nhật thông tin xác thực ở hệ thống đích để ứng dụng tiếp tục kết nối.'],
  organizations: ['1-38', 'Công ty muốn quản lý nhiều tài khoản dưới một tổ chức và chia sẻ tài nguyên AWS giữa các tài khoản.',
    'Tách điều phối tài khoản khỏi hành động chia sẻ tài nguyên cụ thể.',
    'Dùng AWS Organizations để quản lý các tài khoản. Dùng AWS RAM để chia sẻ tài nguyên được hỗ trợ đến tài khoản hoặc đơn vị phù hợp.',
    'Tập hợp tài khoản vào một tổ chức giúp quản trị tập trung. Quyền sử dụng tài nguyên chia sẻ vẫn cần cấu hình tương ứng.'],
  waf: ['1-30', 'Công ty cần giảm tác động của DDoS lên ứng dụng phía sau load balancer.',
    'Phân biệt câu hỏi về DDoS với câu hỏi về mẫu HTTP như SQL injection hay rate limit.',
    'Cân nhắc AWS Shield khi trọng tâm là bảo vệ DDoS và chọn cấp phù hợp với yêu cầu của đề. Dùng AWS WAF khi cần luật lọc request web.',
    'Cả hai có thể bảo vệ một ứng dụng web, nhưng yêu cầu về luật HTTP và yêu cầu về bảo vệ DDoS dẫn đến các lựa chọn khác nhau.'],
  cloudwatch: ['1-28', 'Đội vận hành cần quan sát RAM và dung lượng đĩa từ bên trong các máy EC2.',
    'Chỉ số ở lớp nền tảng hay cần thu thập từ hệ điều hành khách?',
    'Dùng CloudWatch agent trên EC2 để thu thập các chỉ số bộ nhớ và mức sử dụng đĩa theo yêu cầu.',
    'CloudWatch dùng cho telemetry. Khi câu hỏi muốn biết ai gọi API nào, xem CloudTrail.'],
  cloudtrail: ['5-61', 'Đội audit cần biết các lệnh gọi API nào xảy ra và lưu nhật ký để tra cứu về sau.',
    'Tìm các cụm API calls, audit và durably stored.',
    'Dùng AWS CloudTrail để ghi hoạt động API theo loại sự kiện và thiết lập nhật ký phù hợp. Khi đề hỏi thao tác trên đối tượng S3, kiểm tra yêu cầu data events.',
    'CloudTrail trả lời ai đã làm gì qua API. CloudWatch tập trung vào quan sát trạng thái, log ứng dụng và cảnh báo.'],
  config: ['2-35', 'Đội bảo mật muốn phát hiện bucket S3 chuyển sang trạng thái public.',
    'Đề muốn kiểm tra trạng thái cấu hình theo quy tắc hay tìm tác nhân thực hiện thay đổi?',
    'Dùng AWS Config rule để đánh giá cấu hình tài nguyên so với chính sách.',
    'CloudTrail giúp truy vết thao tác. AWS Config dùng để theo dõi cấu hình và đánh giá tuân thủ quy tắc.'],
  backup: ['2-4', 'Bảng DynamoDB cần bản sao lưu sang tài khoản khác để giữ dài hạn, còn ứng dụng cần truy cập bảng qua mạng riêng.',
    'Tách yêu cầu đường truy cập của ứng dụng và yêu cầu đặt bản sao lưu ở tài khoản khác.',
    'Dùng gateway endpoint cho truy cập DynamoDB theo route table. Dùng AWS Backup để tự động hóa việc sao chép bản sao lưu theo yêu cầu.',
    'Sao lưu, nhân bản dữ liệu và định tuyến mạng giải quyết các vấn đề khác nhau. Với yêu cầu khôi phục, xác định rõ bản sao được giữ ở đâu.'],
  storagegateway: ['1-47', 'Ứng dụng tại chỗ cần tiếp tục gửi tệp qua giao diện quen thuộc, rồi tệp được giữ và lưu trữ dài hạn trên AWS.',
    'Đây là giao diện lưu trữ hybrid dùng thường xuyên hay một lần chuyển dữ liệu?',
    'Dùng S3 File Gateway cho giao diện tệp từ on-premises và S3 Lifecycle khi cần chuyển lớp lưu trữ theo tuổi dữ liệu.',
    'Storage Gateway phục vụ luồng truy cập hybrid. Nếu yêu cầu là chuyển một tập tệp sang AWS, xem DataSync.'],
  directconnect: ['2-57', 'Một kết nối Direct Connect là điểm lỗi đơn giữa mạng văn phòng và VPC.',
    'Tìm đường dự phòng thực sự độc lập với kết nối đang dùng.',
    'Bổ sung đường Direct Connect độc lập hoặc VPN qua Internet tùy yêu cầu dự phòng của đề.',
    'Nhiều virtual interface trên cùng một đường vật lý vẫn phụ thuộc vào đường đó. Kiểm tra lớp lỗi mà đề muốn chịu được.'],
  vpn: ['2-57', 'Doanh nghiệp cần một tuyến dự phòng giữa mạng nội bộ và VPC khi kết nối chuyên dụng gặp lỗi.',
    'Phân biệt kết nối mạng-với-mạng và kết nối cho từng thiết bị người dùng.',
    'Site-to-Site VPN phù hợp khi kết nối hai mạng qua Internet. Trong đề, nó là một hướng dự phòng cho Direct Connect.',
    'AWS Client VPN dùng cho truy cập từ thiết bị người dùng. Direct Connect phù hợp khi đề yêu cầu kết nối chuyên dụng.'],
  dms: ['1-36', 'Cơ sở dữ liệu Oracle tại chỗ cần chuyển sang AWS với thay đổi ứng dụng ở mức thấp.',
    'Xem có đổi engine không và bước nào chuyển database, bước nào triển khai ứng dụng.',
    'Dùng AWS DMS cho luồng di chuyển dữ liệu. Với di chuyển cùng engine, đánh giá đích được hỗ trợ để giảm thay đổi ứng dụng.',
    'Đổi engine có thể phát sinh chuyển đổi schema và mã SQL. DMS giải quyết phần di chuyển dữ liệu của kiến trúc.'],
  datasync: ['2-2', 'Tập hồ sơ cũ ở on-premises cần chuyển đến AWS và giữ dài hạn theo mức truy cập thấp.',
    'Tách công cụ chuyển tệp khỏi lựa chọn nơi lưu giữ.',
    'Dùng DataSync cho bước di chuyển dữ liệu. Chọn lớp lưu trữ của S3 theo tần suất truy cập và thời gian có thể chờ lấy lại.',
    'Nếu cần một giao diện tệp hybrid tiếp tục được mount thường xuyên, xem Storage Gateway. DataSync tập trung vào việc chuyển dữ liệu.'],
  athena: ['4-46', 'Một tệp CSV đã nằm trong S3 và cần kiểm tra nhanh bằng SQL.',
    'Đề cần kiểm tra trực tiếp dữ liệu đã có hay cần xây kho phân tích dùng thường xuyên?',
    'Dùng Athena để truy vấn dữ liệu trong S3 bằng SQL. Chọn định dạng và phân vùng phù hợp nếu cần giảm dữ liệu quét.',
    'Nếu chỉ cần khám phá hoặc kiểm tra tệp đã có, ưu tiên cách truy vấn trực tiếp. Với kho BI sử dụng thường xuyên, cân nhắc Redshift theo tải truy vấn.'],
  glue: ['1-4', 'Dữ liệu CSV phải được làm sạch hoặc chuyển sang Parquet mỗi khi có tệp mới.',
    'Cần chuyển đổi dữ liệu hay chỉ truy vấn dữ liệu ở định dạng hiện tại?',
    'Dùng Glue ETL khi đề yêu cầu đọc, biến đổi và ghi lại dữ liệu. Dùng cơ chế sự kiện để gọi job khi tệp đến.',
    'Athena hữu ích cho truy vấn trực tiếp. Glue job phù hợp khi phải tạo ra một bộ tệp đầu ra mới.'],
  redshift: ['2-22', 'Doanh nghiệp muốn xử lý dữ liệu lớn rồi cấp một kho SQL cho các công cụ BI.',
    'Xác định phần chạy framework xử lý và phần phục vụ truy vấn phân tích.',
    'Dùng EMR cho bước xử lý theo framework. Đưa dữ liệu đã xử lý vào Amazon Redshift để phục vụ truy vấn BI.',
    'Đề có thể cần hai dịch vụ vì xử lý batch và phục vụ SQL phân tích là hai trách nhiệm khác nhau.'],
  emr: ['2-22', 'Pipeline dùng framework xử lý dữ liệu lớn, sau đó nhóm BI cần truy vấn dữ liệu đã xử lý.',
    'Tìm từ khóa về framework xử lý như Spark hoặc Hadoop, rồi tìm nơi lưu kết quả cho BI.',
    'Dùng Amazon EMR để chạy công việc xử lý dữ liệu lớn theo framework và Redshift cho kho dữ liệu phân tích trong câu mẫu.',
    'EMR chạy công việc xử lý. Redshift phục vụ truy vấn kho dữ liệu. Chọn theo từng bước của pipeline.'],
  opensearch: ['6-27', 'Nhóm cần tra cứu transcript, lọc theo sắc thái và theo dõi kết quả trên dashboard.',
    'Dịch vụ nào tính sắc thái, dịch vụ nào lập chỉ mục văn bản và hiển thị kết quả?',
    'Dùng Comprehend phân tích sắc thái, OpenSearch lập chỉ mục transcript và lưu kết quả để tìm kiếm, lọc và trực quan hóa.',
    'OpenSearch phục vụ tìm kiếm trên nội dung đã lập chỉ mục. Bước tạo nhãn phân tích cần được xử lý trước.'],
  stepfunctions: ['workflow-example', 'Xử lý đơn hàng gồm nhiều bước: kiểm tra, tính tiền, rồi gửi thông báo. Khi một bước lỗi, hệ thống cần retry hoặc đi theo nhánh xử lý lỗi.',
    'Đề cần lưu trạng thái và quyết định bước tiếp theo, hay chỉ cần trì hoãn việc xử lý một thông điệp?',
    'Dùng Step Functions để mô tả workflow, điều phối các bước và cấu hình retry/catch theo lỗi.',
    'SQS giúp đệm việc và tách producer khỏi consumer. SNS phát thông báo. Khi đề cần quản lý thứ tự và nhánh của một quy trình, xem công cụ điều phối.'],
  cognito: ['1-58', 'Nhân viên cần dùng thông tin đăng nhập Active Directory để truy cập môi trường AWS.',
    'Danh tính cần xác thực là nhân viên dùng thư mục doanh nghiệp hay người dùng của ứng dụng?',
    'Dùng liên kết danh tính doanh nghiệp phù hợp với đích truy cập. Trong câu mẫu về Active Directory và liên kết AWS, đáp án dùng SAML với AD FS.',
    'Cognito hữu ích cho danh tính người dùng ứng dụng. Nếu đề ràng buộc dùng AD và một luồng federation cụ thể, bám sát nguồn danh tính và đích đăng nhập.'],
  cloudformation: ['3-11', 'Một stack chỉ nên báo đã tạo xong sau khi phụ thuộc và ứng dụng trên EC2 được cài đặt thành công.',
    'Phân biệt tạo xong instance với ứng dụng đã thật sự sẵn sàng.',
    'Dùng CreationPolicy để CloudFormation chờ tín hiệu và gửi cfn-signal khi bước cài đặt hoàn tất.',
    'Thứ tự tạo tài nguyên giải quyết phụ thuộc trong stack. Tín hiệu sẵn sàng xử lý điều kiện nghiệp vụ xảy ra bên trong máy.'],
  elasticbeanstalk: ['1-36', 'Ứng dụng web .NET tại chỗ cần chuyển lên AWS với ít thay đổi và khả năng triển khai nhiều AZ.',
    'Tách yêu cầu chạy ứng dụng web khỏi yêu cầu di chuyển cơ sở dữ liệu.',
    'Dùng Elastic Beanstalk với môi trường phù hợp cho ứng dụng web và chọn cấu hình nhiều AZ. Xử lý di chuyển database như một bước riêng.',
    'Nếu mục tiêu là đưa ứng dụng web hiện có lên môi trường quản lý sẵn, ưu tiên đánh giá platform hỗ trợ trước khi cân nhắc viết lại ứng dụng.'],
  globalaccelerator: ['6-15', 'Đối tác chỉ muốn đưa một tập IP ổn định vào danh sách cho phép dù ứng dụng chạy ở nhiều region.',
    'Tìm yêu cầu về IP cố định và endpoint ở nhiều region, thay vì cache nội dung.',
    'Dùng AWS Global Accelerator với endpoint group theo region và đưa load balancer phù hợp vào mỗi nhóm.',
    'CloudFront tập trung vào phân phối nội dung ở edge. Global Accelerator phù hợp khi điểm vào với IP ổn định là ràng buộc của thiết kế.'],
  systemsmanager: ['3-18', 'Ứng dụng cần đọc hostname, cấu hình và một số giá trị nhạy cảm từ kho tập trung.',
    'Kiểm tra xem đề chỉ yêu cầu lưu cấu hình mã hóa hay còn yêu cầu tự động luân chuyển secret.',
    'Dùng Systems Manager Parameter Store với SecureString cho giá trị nhạy cảm trong bài toán lưu cấu hình. Dùng IAM để giới hạn quyền đọc.',
    'Khi có yêu cầu tự động đổi thông tin xác thực của hệ thống đích, so với Secrets Manager và khả năng rotation.'],
  cost: ['2-1', 'Kế toán cần báo cáo chi phí theo phòng ban, trong khi công ty đã mua Savings Plan.',
    'Bài toán cần giảm đơn giá hay cần biết mỗi nhóm đã tiêu bao nhiêu?',
    'Gắn thẻ tài nguyên theo phòng ban và kích hoạt thẻ phân bổ chi phí để dùng trong báo cáo.',
    'Savings Plan xử lý cam kết sử dụng và giá. Cost allocation tags giúp nhóm các khoản chi theo đơn vị cần báo cáo.']
};

const workflowExample = {
  id: 'workflow-example',
  lang: 'vi',
  prompt: '<p>Một ứng dụng kiểm tra đơn hàng, thu tiền, rồi gửi thông báo. Nếu bước thu tiền gặp lỗi tạm thời, ứng dụng cần thử lại bước đó. Nếu vẫn thất bại, luồng phải chuyển sang xử lý lỗi và dừng gửi thông báo. Chọn giải pháp ít phải tự viết logic điều phối nhất.</p>',
  options: [
    '<p>Dùng một SNS topic để phát yêu cầu cho cả ba bước cùng lúc.</p>',
    '<p>Dùng AWS Step Functions, cấu hình Retry và Catch cho bước thu tiền.</p>',
    '<p>Dùng một hàng đợi SQS và cho cả ba worker lấy yêu cầu từ cùng hàng đợi.</p>'
  ],
  correct: [1],
  explanation: '<p>Yêu cầu quyết định là thử lại đúng bước, chuyển nhánh khi hết lượt thử và chỉ gửi thông báo nếu thu tiền thành công. Step Functions biểu diễn thứ tự và nhánh trong workflow. Chỉ thêm SNS hoặc SQS vẫn cần tự xây phần điều phối này.</p>'
};

const transferExercises = {
  iam: {
    prompt: "Nếu hệ thống không còn phục vụ nhân viên đăng nhập mà là một ứng dụng trên EC2 cần đọc đúng một prefix S3, bạn sẽ cấp quyền ở đâu?",
    options: [
      {
        text: "Cấp IAM user riêng và lưu access key dài hạn trong cấu hình ứng dụng.",
        explanation: "Access key có thể dùng để gọi S3, nhưng phát sinh việc lưu, bảo vệ và luân chuyển khóa dài hạn. EC2 có thể nhận thông tin xác thực tạm thời từ role."
      },
      {
        text: "Gắn IAM role vào EC2 qua instance profile, chỉ cấp quyền đọc prefix cần thiết.",
        explanation: "Gắn IAM role qua instance profile cho EC2 và giới hạn s3:GetObject vào các object thuộc prefix cần đọc. Chủ thể đã đổi từ nhân viên dùng SSO sang ứng dụng chạy trên EC2, nên role cấp thông tin xác thực tạm thời cho máy mà không cần luồng đăng nhập của nhân viên. Nếu ứng dụng cần liệt kê, cấp riêng s3:ListBucket với điều kiện prefix phù hợp.",
        correct: true
      },
      {
        text: "Cho ứng dụng dùng luồng SSO của nhân viên để lấy quyền đọc S3.",
        explanation: "SSO của nhân viên dựa trên danh tính và phiên đăng nhập của con người. Workload trên EC2 cần danh tính riêng để chạy tự động."
      }
    ]
  },
  sqs: {
    prompt: "Nếu Dev và Ops đổi sang cùng vận hành một nhóm worker để chia việc, còn mỗi sự kiện chỉ cần một worker xử lý, bạn nên bố trí hàng đợi thế nào?",
    options: [
      {
        text: "Giữ SNS và hai hàng đợi, mỗi nhóm worker đọc một hàng đợi riêng.",
        explanation: "Fan-out tạo hai bản sao của mỗi sự kiện, dẫn đến hai nhóm có thể cùng xử lý một việc dù yêu cầu đã đổi."
      },
      {
        text: "Gửi thẳng vào SNS, cho các worker cùng đăng ký để nhận việc.",
        explanation: "SNS đẩy thông báo đến subscriber. Yêu cầu này cần hàng đợi để một nhóm worker cùng kéo việc theo năng lực xử lý."
      },
      {
        text: "Dùng một hàng đợi SQS chung để các worker chia việc.",
        explanation: "Dùng một hàng đợi SQS cho nhóm worker chia việc. Mục tiêu đã đổi từ gửi một bản cho mỗi nhóm sang phân mỗi việc cho một worker, nên dùng SNS để phát sang hai hàng đợi sẽ tạo thêm một bản việc không cần thiết. Với SQS Standard, thiết kế xử lý idempotent vì thông điệp có thể được giao lại.",
        correct: true
      }
    ]
  },
  s3: {
    prompt: "Công ty phải giữ tệp bảy năm nhưng chỉ đọc thường xuyên trong tháng đầu. Bạn đặt quy tắc vòng đời nào để giảm chi phí mà vẫn giữ đủ hạn?",
    options: [
      {
        text: "Chuyển lớp lưu trữ sau một tháng và đặt thời điểm hết hạn theo mốc giữ bảy năm.",
        explanation: "Đặt Lifecycle Transition sau một tháng sang lớp lưu trữ phù hợp với thời gian truy xuất, rồi đặt Expiration theo thời hạn giữ bảy năm. Mốc một tháng bây giờ là lúc dữ liệu ít được đọc, nên cần giảm chi phí lưu trữ. Xóa ở mốc đó sẽ làm mất dữ liệu trước hạn.",
        correct: true
      },
      {
        text: "Xóa sau một tháng rồi bật Versioning để có thể khôi phục khi cần.",
        explanation: "Versioning giữ các phiên bản theo quy tắc vòng đời riêng. Cách này đánh dấu xóa dữ liệu đang dùng ở mốc một tháng và không thiết lập rõ chính sách giữ và chuyển lớp theo yêu cầu."
      },
      {
        text: "Giữ ở S3 Standard bảy năm rồi xóa đúng hạn.",
        explanation: "Cách này giữ đúng thời hạn, nhưng bỏ qua cơ hội giảm chi phí khi tần suất đọc giảm sau tháng đầu."
      }
    ]
  },
  ec2: {
    prompt: "Tầng web vẫn phải chạy qua nhiều AZ, nhưng lần này tải tăng dần trong vài tuần và Auto Scaling group thường xuyên chạm trần sáu máy. Bạn sẽ chỉnh gì trước?",
    options: [
      {
        text: "Giảm ngưỡng CPU kích hoạt scaling và giữ tối đa sáu máy.",
        explanation: "Group đã chạm giới hạn sáu máy. Báo động kích hoạt sớm hơn cũng không thể cho group vượt giới hạn đó."
      },
      {
        text: "Tăng desired capacity lên tám máy và giữ tối đa sáu máy.",
        explanation: "Desired capacity phải nằm trong min và max của group. Muốn chạy tám máy, cần nâng max trước."
      },
      {
        text: "Rà soát giới hạn và backend, rồi nâng công suất tối đa của group đang trải trên nhiều AZ.",
        explanation: "Giữ phân bố nhiều AZ, xem lại giới hạn công suất và nâng mức tối đa sau khi kiểm tra giới hạn tài nguyên và khả năng chịu tải của backend. Bài gốc đặt trần sáu máy vì đó là đỉnh dự kiến. Khi nhu cầu đã vượt trần, chính sách mở rộng vẫn không thể thêm máy dù tín hiệu tải tiếp tục tăng.",
        correct: true
      }
    ]
  },
  vpc: {
    prompt: "Máy trong private subnet vẫn chỉ cần chủ động kết nối ra ngoài, nhưng API đối tác chỉ có địa chỉ IPv4. Bạn thiết kế đường kết nối ra ngoài thế nào?",
    options: [
      {
        text: "Thêm public NAT gateway và định tuyến IPv4 từ private subnet qua đó.",
        explanation: "Để đi Internet bằng IPv4, đặt public NAT gateway trong public subnet có tuyến ra Internet Gateway, rồi trỏ tuyến IPv4 mặc định của private subnet về NAT gateway. Egress-only internet gateway của bài gốc dành cho IPv6, nên thay đổi họ địa chỉ làm thay đổi cách thiết kế đường ra.",
        correct: true
      },
      {
        text: "Giữ egress-only internet gateway và thêm tuyến IPv4 về gateway này.",
        explanation: "Egress-only internet gateway được dùng cho IPv6, nên không tạo được đường ra tới API chỉ có IPv4."
      },
      {
        text: "Thêm tuyến Internet Gateway trực tiếp từ private subnet, giữ các EC2 chỉ có địa chỉ IPv4 riêng.",
        explanation: "Internet Gateway không biến địa chỉ IPv4 riêng của các EC2 thành địa chỉ có thể truy cập Internet nếu các máy không có đường dịch địa chỉ hoặc IPv4 công khai."
      }
    ]
  },
  rds: {
    prompt: "RDS Multi-AZ đã đáp ứng yêu cầu dự phòng, nhưng báo cáo cuối ngày làm chậm giao dịch vì các truy vấn đọc lớn. Báo cáo chấp nhận dữ liệu trễ đôi chút. Bạn sẽ bổ sung gì?",
    options: [
      {
        text: "Chuyển truy vấn báo cáo vào standby của Multi-AZ DB instance hiện có.",
        explanation: "Standby của mô hình Multi-AZ DB instance được dùng để failover và không có endpoint riêng phục vụ truy vấn báo cáo."
      },
      {
        text: "Giữ Multi-AZ và chuyển các báo cáo chịu được độ trễ sao chép sang read replica.",
        explanation: "Giữ Multi-AZ cho failover và đưa các báo cáo chịu được độ trễ sao chép sang read replica. Nút thắt mới là công suất đọc. Standby của mô hình Multi-AZ DB instance trong bài gốc có nhiệm vụ dự phòng, nên việc giữ standby không tự phân tải truy vấn báo cáo.",
        correct: true
      },
      {
        text: "Tạo thêm một bản sao lưu hàng ngày và giữ báo cáo trên máy chính.",
        explanation: "Sao lưu giúp khôi phục dữ liệu. Nó không tự cung cấp công suất đọc cho các truy vấn vẫn chạy trên máy chính."
      }
    ]
  },
  aurora: {
    prompt: "Giờ các Aurora replica đều có cấu hình giống nhau. Báo cáo có thể chạy trên bất kỳ replica nào và không cần nhóm máy riêng. Ứng dụng nên dùng endpoint nào cho báo cáo?",
    options: [
      {
        text: "Tạo hai custom endpoint rồi chia replica thành hai nhóm riêng.",
        explanation: "Cách này áp đặt việc tách nhóm mà báo cáo không còn cần. Reader endpoint có thể phân phối kết nối đọc tới các Aurora Replica khả dụng."
      },
      {
        text: "Cho báo cáo và các giao dịch ghi đều dùng cluster endpoint.",
        explanation: "Cluster endpoint hướng vào writer. Dồn báo cáo vào đó làm mất lợi ích phân tải sang các replica."
      },
      {
        text: "Dùng reader endpoint cho báo cáo và giữ cluster endpoint cho ghi.",
        explanation: "Dùng Aurora reader endpoint cho lưu lượng báo cáo, giữ cluster endpoint cho ghi. Khi bỏ yêu cầu cô lập hai nhóm instance, điểm đọc chung đã đáp ứng việc kết nối tới replica. Custom endpoint hữu ích khi cần chọn một tập instance cụ thể.",
        correct: true
      }
    ]
  },
  dynamodb: {
    prompt: "Dữ liệu đã được kiểm tra trước khi ghi. Yêu cầu mới là cập nhật chỉ mục tìm kiếm sau mỗi lần một item DynamoDB thay đổi. Bạn đặt Lambda ở đâu?",
    options: [
      {
        text: "Chỉ gọi Lambda trước khi một ứng dụng ghi item vào bảng.",
        explanation: "Lambda sẽ không thấy các thay đổi đến từ các đường ghi khác. Chạy trước khi ghi cũng có thể cập nhật chỉ mục cho thao tác ghi không thành công."
      },
      {
        text: "Dùng DynamoDB Streams để gọi Lambda sau khi item thay đổi.",
        explanation: "Bật DynamoDB Streams và cho Lambda đọc thay đổi để cập nhật chỉ mục. Bài gốc phải biến đổi dữ liệu trước khi lưu, còn tác vụ mới cần bản ghi thay đổi sau khi lưu. Đặt hàm sau bảng cũng cho phép bắt các thay đổi đến từ những đường ghi khác nhau.",
        correct: true
      },
      {
        text: "Chạy Lambda quét toàn bộ bảng mỗi đêm.",
        explanation: "Quét định kỳ có thể cập nhật trạng thái theo lô, nhưng không đáp ứng yêu cầu xử lý sau mỗi thay đổi và lặp lại việc đọc cả item không đổi."
      }
    ]
  },
  lambda: {
    prompt: "Bước ẩn danh nay xử lý từng tệp rất lớn. Mỗi lần chạy khoảng 45 phút và chương trình đã đóng gói dưới dạng container. Bạn chọn cách chạy nào để công việc hoàn tất?",
    options: [
      {
        text: "Chạy container như một ECS task trên Fargate, khởi chạy khi có sự kiện.",
        explanation: "Chạy công việc bằng ECS task trên Fargate và dùng sự kiện phù hợp để khởi chạy task. Yêu cầu thời lượng mới vượt giới hạn một lần chạy Lambda, trong khi container vẫn cần chạy cho đến khi xử lý xong tệp. Tăng timeout trong giới hạn Lambda không đáp ứng được yêu cầu đó.",
        correct: true
      },
      {
        text: "Tăng timeout Lambda để một lần gọi xử lý tệp đủ 45 phút.",
        explanation: "Thời gian xử lý vượt giới hạn của một lần gọi Lambda, dù chọn ảnh container làm gói triển khai."
      },
      {
        text: "Đóng gói bằng ảnh container trong ECR và giữ Lambda như hiện tại.",
        explanation: "ECR chỉ thay nơi lưu gói triển khai. Kích thước và định dạng của ảnh không kéo dài thời gian thực thi của Lambda."
      }
    ]
  },
  cloudfront: {
    prompt: "Trang chỉ phân phối ảnh và CSS công khai, giống nhau cho mọi người. Mục tiêu là giảm tải origin khi các tệp phổ biến được tải lại. Bạn cấu hình CloudFront thế nào?",
    options: [
      {
        text: "Chạy Lambda@Edge để xác thực mọi yêu cầu tải ảnh và CSS.",
        explanation: "Tài nguyên đã công khai và giống nhau cho mọi người. Thêm xác thực không tạo khả năng dùng lại nội dung ở edge, đồng thời đưa vào một bước xử lý không cần thiết."
      },
      {
        text: "Dùng CloudFront với TTL bằng 0 để origin trả dữ liệu cho mọi lượt tải.",
        explanation: "Khi cache bị vô hiệu hóa, các yêu cầu lặp lại vẫn phải chuyển tới origin, nên mục tiêu giảm tải origin không đạt được."
      },
      {
        text: "Cho CloudFront cache các tệp tĩnh với TTL theo tần suất cập nhật.",
        explanation: "Dùng CloudFront cache cho nội dung tĩnh và chọn TTL phù hợp với chu kỳ cập nhật tệp. Bài gốc có yêu cầu xử lý đăng nhập ở edge. Bài mới chỉ cần tái sử dụng nội dung giống hệt nhau, nên cấu hình cache giải quyết trực tiếp phần tải và độ trễ.",
        correct: true
      }
    ]
  },
  route53: {
    prompt: "Công ty không còn buộc người dùng từng quốc gia vào một Region. Miễn endpoint hoạt động, họ muốn ưu tiên Region cho độ trễ tốt hơn. Bạn đổi routing policy thế nào?",
    options: [
      {
        text: "Dùng Latency Routing với đánh giá tình trạng endpoint phù hợp.",
        explanation: "Chọn Route 53 Latency Routing, kết hợp đánh giá tình trạng endpoint phù hợp với cấu hình. Khi mục tiêu đổi sang độ trễ, điều quan trọng là kết nối tốt hơn tới Region đang phục vụ. Ánh xạ theo quốc gia có thể giữ người dùng ở một Region ngay cả khi Region khác cho độ trễ thấp hơn.",
        correct: true
      },
      {
        text: "Giữ Geolocation Routing và ánh xạ mỗi nước vào một Region cố định.",
        explanation: "Quốc gia chỉ cho biết vị trí theo quy tắc đã đặt, không phải Region nào có độ trễ tốt hơn cho kết nối của người dùng."
      },
      {
        text: "Dùng Weighted Routing chia đều yêu cầu giữa các Region.",
        explanation: "Trọng số chia lưu lượng theo tỷ lệ đã chọn, nên một lượt truy cập vẫn có thể được đưa về Region có độ trễ cao hơn."
      }
    ]
  },
  elb: {
    prompt: "Ứng dụng phía sau load balancer chuyển từ HTTP sang giao thức TCP riêng. Không cần định tuyến theo URL, chỉ cần chuyển kết nối tới máy khỏe. Bạn chọn loại nào?",
    options: [
      {
        text: "Giữ ALB và định tuyến theo URL đến các máy khỏe.",
        explanation: "Ứng dụng dùng TCP với giao thức riêng, không có URL HTTP để ALB so khớp."
      },
      {
        text: "Dùng Network Load Balancer với TCP listener và health check phù hợp.",
        explanation: "Chọn Network Load Balancer với TCP listener và health check phù hợp. Bài gốc chọn ALB vì cần hiểu request HTTP và áp dụng kiểm soát ở lớp web. Khi ứng dụng nói giao thức TCP riêng, load balancer cần phân phối kết nối ở lớp truyền tải.",
        correct: true
      },
      {
        text: "Chỉ dùng Route 53 Weighted Routing để trả về địa chỉ của các máy.",
        explanation: "DNS quyết định kết quả phân giải tên, còn bài này cần phân phối các kết nối TCP thực tế đến target khỏe qua load balancer."
      }
    ]
  },
  autoscaling: {
    prompt: "Tải tăng đều vào 8 giờ sáng mỗi ngày và máy mới cần vài phút để sẵn sàng. Chờ chỉ số tải vượt ngưỡng khiến người dùng đầu giờ phải đợi. Bạn bổ sung cách mở rộng nào?",
    options: [
      {
        text: "Chỉ hạ ngưỡng CPU của chính sách theo tải.",
        explanation: "Ngưỡng thấp hơn có thể phản ứng sớm khi tải đã tăng, nhưng vẫn phụ thuộc vào thời điểm số liệu vượt ngưỡng và thời gian khởi động máy."
      },
      {
        text: "Nâng mức tối thiểu cả ngày để duy trì công suất cao liên tục.",
        explanation: "Cách này có thể phục vụ giờ cao điểm, nhưng giữ dư công suất trong các khung giờ thấp tải dù thời điểm cần máy đã dự báo được."
      },
      {
        text: "Đặt scheduled scaling trước 8 giờ, giữ scaling theo tải cho biến động bất thường.",
        explanation: "Thêm scheduled scaling trước 8 giờ để tăng công suất đủ sớm, giữ chính sách theo tải để xử lý biến động bất thường. Bài gốc xử lý tải phản ứng theo nhu cầu. Giờ cao điểm đã biết trước cho phép chuẩn bị máy trước khi request tới và tránh thời gian khởi động nằm trên đường phục vụ.",
        correct: true
      }
    ]
  },
  ebs: {
    prompt: "Dữ liệu đang nằm trên ổ EBS của một EC2, nhưng nay nhiều EC2 Linux ở các AZ khác nhau cần cùng sửa các tệp qua NFS. Bạn chuyển phần lưu trữ dùng chung đi đâu?",
    options: [
      {
        text: "Gắn volume EBS có Multi-Attach cho tất cả các máy ở nhiều AZ.",
        explanation: "EBS Multi-Attach không chia sẻ volume giữa các AZ. Một volume block gắn nhiều máy cũng không tự cung cấp giao diện NFS."
      },
      {
        text: "Dùng Amazon EFS để các EC2 mount cùng hệ thống tệp qua NFS.",
        explanation: "Dùng Amazon EFS cho tập tệp dùng chung. Đề đã đổi từ thiết bị block của một máy sang một hệ thống tệp NFS cho nhiều máy ở nhiều AZ. Việc cấp thêm volume EBS sẽ tạo thêm thiết bị block, không tạo ra một cây thư mục dùng chung giữa các máy.",
        correct: true
      },
      {
        text: "Cho ứng dụng thao tác trực tiếp trên bucket S3 như trên NFS đang dùng.",
        explanation: "S3 phục vụ object qua API. Việc chuyển sang S3 sẽ đổi giao diện ứng dụng thay vì đáp ứng yêu cầu giữ NFS."
      }
    ]
  },
  efs: {
    prompt: "Nhóm không còn cần mount NFS hay mở tệp theo POSIX. Ứng dụng chỉ tải ảnh lên và lấy ảnh về qua API, đồng thời cần tự chuyển ảnh cũ sang lớp lưu trữ rẻ hơn. Bạn chọn gì?",
    options: [
      {
        text: "Lưu ảnh trong S3 và dùng Lifecycle Transition cho ảnh cũ.",
        explanation: "Dùng Amazon S3 và Lifecycle Transition cho ảnh cũ. EFS phù hợp khi nhiều máy cần thao tác trên một hệ thống tệp. Khi giao diện chuyển sang API và đơn vị lưu trữ là đối tượng độc lập, S3 đáp ứng cả hai yêu cầu API và quản lý vòng đời.",
        correct: true
      },
      {
        text: "Giữ EFS rồi tăng throughput để phục vụ lượt tải ảnh cũ.",
        explanation: "Throughput ảnh hưởng tốc độ truyền dữ liệu. Nó không giúp tự chuyển ảnh sang lớp lưu trữ S3 theo tuổi object, và ứng dụng đã bỏ yêu cầu mount tệp."
      },
      {
        text: "Dùng EBS cho từng EC2 rồi tạo snapshot định kỳ.",
        explanation: "Snapshot giữ bản sao volume để khôi phục. Nó không tạo một kho object truy cập qua API cho nhiều máy."
      }
    ]
  },
  fsx: {
    prompt: "Ứng dụng bỏ Windows, SMB và Active Directory. Các máy Linux cần mount kho tệp qua NFS và chia sẻ qua nhiều AZ. Bạn chọn dịch vụ lưu trữ nào?",
    options: [
      {
        text: "Giữ FSx for Windows File Server và yêu cầu các máy Linux mount qua SMB.",
        explanation: "SMB có thể được Linux hỗ trợ, nhưng giả thiết mới yêu cầu NFS. Giữ giao thức Windows không đáp ứng ràng buộc đó."
      },
      {
        text: "Cấp một EBS volume riêng cho mỗi EC2 Linux.",
        explanation: "Mỗi máy có ổ riêng nên không nhìn thấy một hệ thống tệp đồng nhất qua các AZ."
      },
      {
        text: "Dùng EFS cho hệ thống tệp NFS dùng chung giữa các máy Linux ở nhiều AZ.",
        explanation: "Chọn Amazon EFS theo yêu cầu chia sẻ tệp NFS. Điểm quyết định của FSx for Windows File Server trong bài gốc là SMB và tích hợp Active Directory. Khi chuẩn giao tiếp của các máy đã đổi sang NFS và không còn phụ thuộc hệ Windows, EFS phù hợp trực tiếp hơn.",
        correct: true
      }
    ]
  },
  elasticache: {
    prompt: "Trang đã loại bỏ truy vấn CSDL lặp lại. Vấn đề còn lại là ảnh và JavaScript tải chậm cho người dùng ở xa. Bạn ưu tiên lớp cache nào?",
    options: [
      {
        text: "Mở rộng ElastiCache để lưu thêm kết quả truy vấn cơ sở dữ liệu.",
        explanation: "Nút thắt truy vấn lặp lại đã được xử lý. Mở rộng cache dữ liệu không đưa tệp tĩnh đến gần người dùng ở xa."
      },
      {
        text: "Đặt CloudFront trước origin và cache ảnh, JavaScript ở edge.",
        explanation: "Ưu tiên CloudFront trước origin để cache nội dung tĩnh gần người dùng. Bài gốc có độ trễ bên trong ứng dụng nên ElastiCache giúp giảm công việc backend. Nút thắt mới nằm trên đường phân phối tệp, nên cache dữ liệu trong bộ nhớ ở backend không rút ngắn quãng đường tới người dùng.",
        correct: true
      },
      {
        text: "Thêm read replica cho cơ sở dữ liệu.",
        explanation: "Replica tăng công suất đọc CSDL. Tải ảnh và JavaScript từ origin vẫn đi qua cùng tuyến mạng tới người dùng."
      }
    ]
  },
  sns: {
    prompt: "Ứng dụng không gửi email và chỉ có một nhóm worker. Khi backend bận, công việc phải được giữ lại để worker chủ động lấy sau. Bạn đặt thành phần nào ở giữa?",
    options: [
      {
        text: "Dùng một hàng đợi SQS để worker lấy công việc khi sẵn sàng.",
        explanation: "Đặt SQS giữa nguồn và worker. Bài gốc cần SNS đẩy thông báo tới người đăng ký. Khi yêu cầu chuyển sang giữ tồn đọng để một nhóm worker chủ động lấy theo khả năng xử lý, hàng đợi giải quyết trực tiếp việc đệm và phân phối công việc.",
        correct: true
      },
      {
        text: "Giữ SNS và đẩy trực tiếp mỗi sự kiện đến endpoint của worker.",
        explanation: "Đẩy trực tiếp phù hợp khi subscriber sẵn sàng nhận. Yêu cầu mới cần lượng việc tồn đọng có thể được nhóm worker chủ động xử lý sau."
      },
      {
        text: "Lưu theo thứ tự thời gian vào CloudWatch Logs và cho worker đọc log định kỳ.",
        explanation: "CloudWatch Logs lưu bản ghi quan sát. Nó không cung cấp cơ chế hàng đợi công việc như nhận, ẩn tạm và xác nhận từng message."
      }
    ]
  },
  eventbridge: {
    prompt: "Dữ liệu không còn phải xử lý ngay khi có tệp mới. Đội phân tích muốn chạy một Glue job duy nhất mỗi đêm, kể cả những ngày tệp đến ở các giờ khác nhau. Đổi cách kích hoạt thế nào?",
    options: [
      {
        text: "Giữ quy tắc Object Created để chạy Glue job cho từng tệp.",
        explanation: "Quy tắc này có thể khởi chạy nhiều job trong ngày. Giả thiết mới chỉ muốn một lô chạy vào khung giờ cố định."
      },
      {
        text: "Thêm cả lịch đêm và quy tắc chạy theo từng tệp.",
        explanation: "Job vẫn phát sinh ngoài lịch và có thể xử lý cùng dữ liệu nhiều lần, trái với điều kiện mỗi đêm một lượt."
      },
      {
        text: "Dùng EventBridge Scheduler chạy Glue job mỗi đêm, bỏ trigger theo từng tệp.",
        explanation: "Dùng EventBridge Scheduler để gọi Glue job theo lịch với quyền phù hợp, bỏ kích hoạt theo từng sự kiện tạo đối tượng. Đơn vị xử lý mới là một lô theo giờ đã định. Kích hoạt theo từng tệp có thể chạy cùng một job nhiều lần trong ngày và không tạo được lô thống nhất.",
        correct: true
      }
    ]
  },
  kinesis: {
    prompt: "Luồng log chỉ cần được giao theo lô vào S3. Không còn cần ứng dụng tự đọc lại dòng sự kiện hay xử lý bản ghi theo thời gian thực. Bạn đơn giản hóa pipeline ra sao?",
    options: [
      {
        text: "Giữ Kinesis Data Streams và tự viết, vận hành consumer ghi lô ra S3.",
        explanation: "Cách này có thể làm được, nhưng consumer riêng không còn cần thiết khi chỉ phải giao dữ liệu tới một đích được hỗ trợ."
      },
      {
        text: "Dùng Amazon Data Firehose để đệm và giao log vào S3.",
        explanation: "Dùng Amazon Data Firehose để đệm và giao dữ liệu vào S3. Kinesis Data Streams phù hợp khi cần consumer quản lý việc đọc và xử lý luồng. Khi yêu cầu chỉ còn giao dữ liệu đến một đích được hỗ trợ, Firehose đảm nhận bước đó mà không cần tự vận hành consumer.",
        correct: true
      },
      {
        text: "Đẩy log vào SNS với kỳ vọng topic tự gom tệp ghi vào S3.",
        explanation: "SNS phân phối thông báo tới subscriber. Topic không tự gom và giao log thành các object S3 như Firehose."
      }
    ]
  },
  apigateway: {
    prompt: "API chuyển sang trả trạng thái tài khoản riêng cho từng người, yêu cầu dữ liệu luôn mới, nhưng vẫn phải bảo vệ backend khỏi lưu lượng tăng đột biến. Bạn giữ tính năng nào?",
    options: [
      {
        text: "Giữ throttling và tắt cache ở phương thức phải trả trạng thái mới.",
        explanation: "Giữ throttling và tắt cache cho phương thức cần dữ liệu mới. Trong bài gốc, cache giảm số lần backend tạo lại kết quả có thể dùng chung hoặc dùng lại. Khi phản hồi phụ thuộc người dùng và thời điểm, reuse phản hồi có thể trả dữ liệu sai hoặc cũ. Giới hạn tốc độ vẫn trực tiếp bảo vệ backend.",
        correct: true
      },
      {
        text: "Giữ cache với TTL dài để tăng khả năng trả kết quả mà không gọi backend.",
        explanation: "TTL dài làm tăng nguy cơ trả trạng thái đã cũ. Phân vùng cache theo tài khoản, nếu có, cũng không giải quyết yêu cầu luôn mới."
      },
      {
        text: "Tắt throttling nhưng vẫn cache riêng cho từng người.",
        explanation: "Cache riêng vẫn có thể trả phản hồi cũ. Tắt throttling còn bỏ lớp bảo vệ khi lưu lượng tăng đột biến."
      }
    ]
  },
  ecs: {
    prompt: "Container không còn xử lý một tệp rồi thoát. Nó là API luôn mở và phải khôi phục đủ hai bản sao sau khi một task lỗi. Bạn triển khai các task thế nào?",
    options: [
      {
        text: "Gọi RunTask hai lần trong đợt triển khai và để các task tự chạy.",
        explanation: "Hai task ban đầu có thể chạy đúng, nhưng RunTask đơn lẻ không duy trì desired count khi một task bị dừng."
      },
      {
        text: "Cấu hình EventBridge gọi RunTask sau mỗi yêu cầu HTTP.",
        explanation: "Chạy task cho từng request tạo mô hình xử lý theo sự kiện. Đề cần một API luôn mở với hai bản sao được duy trì."
      },
      {
        text: "Tạo ECS service với desired count bằng hai và phân phối request vào các task.",
        explanation: "Dùng ECS service với desired count bằng hai, gắn load balancer nếu cần phân phối request. Bài gốc khởi chạy một task cho một sự kiện. API luôn mở cần cơ chế theo dõi số bản sao và tự thay task lỗi, đúng với vai trò của ECS service.",
        correct: true
      }
    ]
  },
  eks: {
    prompt: "Cụm Kubernetes đã bảo vệ dữ liệu lưu trữ theo yêu cầu. Vấn đề mới là mật khẩu RDS phải đổi định kỳ và pod phải dùng giá trị hiện hành. Bạn thêm gì?",
    options: [
      {
        text: "Đổi khóa KMS dùng ở lớp lưu trữ của cụm EKS theo cùng chu kỳ với mật khẩu.",
        explanation: "Đổi khóa bảo vệ dữ liệu lưu trữ không thực hiện thay mật khẩu trong RDS, cũng không cập nhật giá trị mà pod đang dùng."
      },
      {
        text: "Dùng Secrets Manager rotation cho RDS và cho workload lấy giá trị hiện hành.",
        explanation: "Dùng Secrets Manager với rotation phù hợp cho RDS, cấp cho workload quyền lấy secret và cấu hình ứng dụng tải lại giá trị hiện hành. Bài gốc bảo vệ secret khi lưu ở lớp cụm. Yêu cầu mới là đổi thông tin xác thực tại database và đưa giá trị mới tới ứng dụng, nên chỉ đổi cấu hình mã hóa ở EKS không giải quyết được.",
        correct: true
      },
      {
        text: "Chỉ đặt mật khẩu vào Kubernetes Secret rồi khởi động lại pod mỗi tuần.",
        explanation: "Pod chỉ đọc lại giá trị đã lưu. Nếu chưa có quy trình đổi mật khẩu tại RDS và cập nhật secret, khởi động lại không đáp ứng rotation."
      }
    ]
  },
  ecr: {
    prompt: "Ảnh container vẫn giữ trong ECR, nhưng chương trình nay phải phục vụ HTTP liên tục và giữ nhiều bản sao. Bạn đổi gì trong kiến trúc?",
    options: [
      {
        text: "Giữ ảnh trong ECR và chạy ECS service trên Fargate với load balancer phù hợp.",
        explanation: "Giữ ECR làm kho ảnh và triển khai một ECS service trên Fargate, đặt ALB trước các task khi cần. Thay đổi nằm ở runtime: API cần tiến trình thường trực và số bản sao được duy trì. ECR vẫn lưu đúng artefact, còn Lambda của bài gốc phục vụ mô hình thực thi theo lần gọi.",
        correct: true
      },
      {
        text: "Chuyển sang kho ảnh khác và giữ nguyên Lambda làm runtime.",
        explanation: "Đổi registry chỉ thay nơi giữ artefact. Nó không tạo tiến trình HTTP thường trực hay duy trì số bản sao đang chạy."
      },
      {
        text: "Giữ ECR và chạy một ECS task đơn lẻ một lần cho mỗi lần triển khai.",
        explanation: "Task đơn lẻ có thể phục vụ HTTP khi đang chạy, nhưng không bảo đảm khôi phục và duy trì nhiều bản sao nếu task dừng."
      }
    ]
  },
  kms: {
    prompt: "Đội ứng dụng đã có khóa KMS phù hợp. Yêu cầu mới là tự đổi mật khẩu database và phân phối mật khẩu hiện hành cho ứng dụng. Bạn bổ sung cơ chế nào?",
    options: [
      {
        text: "Tạo thêm KMS key và mã hóa lại bản lưu mật khẩu theo lịch.",
        explanation: "Mã hóa lại thay cách bảo vệ bản lưu, chứ không thay mật khẩu database hay giá trị ứng dụng cần dùng."
      },
      {
        text: "Chỉ bật tự động luân chuyển khóa KMS hiện tại.",
        explanation: "Luân chuyển KMS key xử lý vòng đời vật liệu khóa. RDS vẫn dùng cùng mật khẩu nếu không có quy trình cập nhật thông tin xác thực."
      },
      {
        text: "Dùng Secrets Manager để luân chuyển mật khẩu RDS, dùng KMS để bảo vệ secret nếu phù hợp.",
        explanation: "Dùng Secrets Manager để giữ giá trị và thực hiện rotation với cấu hình phù hợp cho database. KMS vẫn có thể bảo vệ secret khi lưu, nhưng vòng đời khóa và vòng đời mật khẩu là hai việc khác nhau. Thay khóa mã hóa không tự cập nhật mật khẩu mà database chấp nhận.",
        correct: true
      }
    ]
  },
  secrets: {
    prompt: "Ứng dụng đã bỏ mật khẩu database, chỉ còn lưu tên máy chủ, cờ tính năng và một số chuỗi cần mã hóa, không có yêu cầu rotation. Bạn chọn kho cấu hình nào?",
    options: [
      {
        text: "Giữ Secrets Manager và tạo rotation cho cả hostname, cờ tính năng và chuỗi cấu hình.",
        explanation: "Luân chuyển các giá trị cấu hình không phải yêu cầu mới và có thể thay đổi cấu hình ứng dụng ngoài ý muốn. Secrets Manager hợp lý khi cần vòng đời secret thực sự."
      },
      {
        text: "Dùng Parameter Store cho cấu hình và SecureString cho giá trị cần mã hóa.",
        explanation: "Dùng Systems Manager Parameter Store cho cấu hình, với SecureString cho giá trị nhạy cảm. Lý do chính chọn Secrets Manager trong bài gốc là quản lý thông tin xác thực cần luân chuyển. Khi dữ liệu chỉ là tham số cấu hình, Parameter Store đáp ứng trực tiếp việc lưu và phân quyền đọc.",
        correct: true
      },
      {
        text: "Lưu tất cả dưới dạng tham số String thông thường trong Parameter Store.",
        explanation: "String đáp ứng cấu hình thông thường. Nó không đáp ứng điều kiện mã hóa riêng cho các giá trị nhạy cảm mà đề nêu."
      }
    ]
  },
  organizations: {
    prompt: "Kết nối chia sẻ tài nguyên đã xong. Đội quản trị muốn mọi tài khoản thành viên trong một OU bị giới hạn không được tạo tài nguyên ngoài các Region cho phép. Bạn đổi từ RAM sang cơ chế nào?",
    options: [
      {
        text: "Đặt SCP phù hợp trên OU và rà soát các ngoại lệ cần thiết.",
        explanation: "Áp dụng service control policy phù hợp lên OU và kiểm tra các ngoại lệ cho dịch vụ toàn cầu. RAM trả lời tài nguyên nào được chia sẻ. SCP đặt giới hạn quyền tối đa cho tài khoản thành viên. Ràng buộc mới cần hàng rào quyền ở cấp OU, còn quyền thực hiện thao tác hợp lệ vẫn đến từ IAM.",
        correct: true
      },
      {
        text: "Giới hạn chia sẻ tài nguyên của OU qua chính sách AWS RAM.",
        explanation: "RAM điều khiển chia sẻ tài nguyên được hỗ trợ. Nó không đặt giới hạn chung lên hành động tạo tài nguyên của mọi tài khoản thành viên."
      },
      {
        text: "Cập nhật quyền của riêng tài khoản quản lý Organizations.",
        explanation: "Yêu cầu áp dụng cho các tài khoản thành viên trong OU. Chỉ đổi quyền ở tài khoản quản lý không tự giới hạn hành động của các tài khoản này."
      }
    ]
  },
  waf: {
    prompt: "Đề mới không hỏi cách giảm tác động DDoS nói chung. Đội vận hành muốn chặn một mẫu request HTTP đến đường dẫn cụ thể của ALB, đồng thời giữ các request khác. Bạn dùng gì?",
    options: [
      {
        text: "Chỉ dùng Shield Advanced và chờ dịch vụ phân biệt đường dẫn URL.",
        explanation: "Shield tập trung vào bảo vệ DDoS. Yêu cầu mới cần một luật rõ ràng so khớp thuộc tính request HTTP."
      },
      {
        text: "Dùng security group của ALB để chặn riêng đường dẫn cần lọc.",
        explanation: "Security group xét lưu lượng theo các thông tin mạng như giao thức, địa chỉ và cổng. Nó không đọc đường dẫn URL để chọn request."
      },
      {
        text: "Gắn web ACL AWS WAF vào ALB và đặt điều kiện theo đường dẫn, mẫu request.",
        explanation: "Dùng AWS WAF web ACL gắn với ALB và giới hạn luật vào đường dẫn hoặc thuộc tính request cần kiểm soát. Shield phù hợp với trọng tâm DDoS của bài gốc. Yêu cầu mới cần đọc và so khớp nội dung HTTP trước khi quyết định cho qua, đó là phần WAF xử lý.",
        correct: true
      }
    ]
  },
  cloudwatch: {
    prompt: "Đội audit ngừng hỏi RAM và dung lượng đĩa. Họ muốn truy vết ai gọi API xóa một đối tượng S3 và thời điểm xảy ra. Bạn đổi sang nguồn dữ liệu nào?",
    options: [
      {
        text: "Tăng tần suất CloudWatch agent thu RAM và dung lượng đĩa.",
        explanation: "Chỉ số hệ điều hành cho biết mức sử dụng tài nguyên, không ghi danh tính hoặc thao tác xóa S3 object."
      },
      {
        text: "Bật CloudTrail S3 data events cho bucket cần truy vết.",
        explanation: "Cấu hình CloudTrail ghi S3 data events phù hợp cho bucket cần giám sát. CloudWatch agent trong bài gốc thu chỉ số bên trong EC2. Câu hỏi mới cần danh tính, thao tác API và đối tượng, nên phải lấy bản ghi hoạt động API thay vì suy đoán từ chỉ số sử dụng.",
        correct: true
      },
      {
        text: "Chỉ xem management event history mặc định của CloudTrail.",
        explanation: "Xóa object là thao tác trên dữ liệu S3. Cần ghi data events phù hợp, thay vì chỉ dựa vào lịch sử management events."
      }
    ]
  },
  cloudtrail: {
    prompt: "Không cần truy vết ai thay đổi bucket. Đội bảo mật cần liên tục phát hiện bucket nào đang ở trạng thái public và báo vi phạm quy tắc. Bạn dùng dịch vụ nào?",
    options: [
      {
        text: "Dùng AWS Config đánh giá cấu hình bucket bằng quy tắc kiểm tra public access.",
        explanation: "Dùng AWS Config với quy tắc đánh giá quyền truy cập công khai của bucket. CloudTrail ghi các thao tác đã xảy ra. Câu hỏi mới yêu cầu so sánh trạng thái cấu hình với chuẩn tuân thủ, kể cả khi chỉ cần biết cấu hình hiện tại mà chưa xác định được người thay đổi.",
        correct: true
      },
      {
        text: "Chỉ đặt CloudTrail cảnh báo mỗi khi thấy một API sửa bucket policy.",
        explanation: "Nhật ký thao tác hỗ trợ điều tra, nhưng cảnh báo một API chưa cho biết bucket hiện có public hay không, cũng không bao quát mọi đường cấu hình dẫn tới trạng thái đó."
      },
      {
        text: "Dùng CloudWatch báo động dựa theo tổng dung lượng lưu trữ S3.",
        explanation: "Dung lượng object đo mức sử dụng lưu trữ. Nó không cho biết cấu hình quyền truy cập công khai."
      }
    ]
  },
  config: {
    prompt: "AWS Config đã phát hiện bucket không tuân thủ. Yêu cầu mới là tìm tài khoản hoặc role đã thực hiện thay đổi và thời điểm API được gọi. Bạn tra ở đâu?",
    options: [
      {
        text: "Chỉ xem kết quả compliant hoặc noncompliant của AWS Config.",
        explanation: "Kết quả cho biết tài nguyên có đáp ứng quy tắc hay không. Nó không trả lời trực tiếp role nào gọi API thay đổi."
      },
      {
        text: "Dùng CloudWatch metric về số lần lỗi truy cập bucket để tìm người thay đổi.",
        explanation: "Chỉ số tổng hợp không chứa danh tính chủ thể và request thay đổi cấu hình cụ thể."
      },
      {
        text: "Tra CloudTrail để đối chiếu danh tính và thời điểm gọi API liên quan.",
        explanation: "Tra sự kiện quản lý liên quan trong CloudTrail để lấy thông tin danh tính và thời điểm gọi API. AWS Config cho thấy cấu hình và kết quả đánh giá. Khi câu hỏi đổi sang tác nhân thực hiện thay đổi, bản ghi hoạt động API mới chứa thông tin cần đối chiếu.",
        correct: true
      }
    ]
  },
  backup: {
    prompt: "Bản sao lưu DynamoDB sang tài khoản khác vẫn được giữ theo yêu cầu. Doanh nghiệp thêm mục tiêu để ứng dụng phục vụ đọc và ghi ở Region khác khi Region chính gián đoạn. Bạn bổ sung gì?",
    options: [
      {
        text: "Tăng tần suất AWS Backup và khôi phục bảng sang Region khác sau khi có sự cố.",
        explanation: "Cách này cải thiện khả năng khôi phục, nhưng ứng dụng vẫn phải chờ khôi phục và đổi đích trước khi bảng nhận được lượt đọc và ghi."
      },
      {
        text: "Bổ sung DynamoDB global tables và thiết kế chuyển lưu lượng giữa Region, giữ backup theo yêu cầu.",
        explanation: "Cân nhắc DynamoDB global tables cho bản sao hoạt động ở nhiều Region và thiết kế ứng dụng chuyển sang Region còn phục vụ. AWS Backup vẫn dùng cho mục tiêu sao lưu và khôi phục. Yêu cầu mới cần một bảng sẵn sàng nhận traffic, trong khi bản backup phải qua bước khôi phục trước khi dùng.",
        correct: true
      },
      {
        text: "Sao chép thêm bản backup sang một tài khoản, không triển khai bảng phục vụ ở Region phụ.",
        explanation: "Bản sao backup giúp giữ dữ liệu ngoài tài khoản chính. Nó vẫn chỉ là bản để khôi phục, nên không có bảng đang hoạt động ở Region phụ."
      }
    ]
  },
  storagegateway: {
    prompt: "Hệ thống tại chỗ sắp ngừng hoạt động. Chỉ cần chuyển tập tệp hiện có vào S3 một lần, rồi kiểm tra dữ liệu và bỏ giao diện chia sẻ tại chỗ. Bạn chọn cách di chuyển nào?",
    options: [
      {
        text: "Dùng AWS DataSync chuyển tập tệp sang S3 rồi xác minh kết quả.",
        explanation: "Dùng AWS DataSync cho lần di chuyển từ nguồn tệp được hỗ trợ sang S3. File Gateway trong bài gốc duy trì một giao diện truy cập hybrid. Khi hệ thống nguồn bị ngừng và không ai cần mount tiếp, công cụ chuyển dữ liệu đáp ứng mục tiêu mà không tạo thêm dịch vụ truy cập thường trực.",
        correct: true
      },
      {
        text: "Duy trì File Gateway sau khi máy chủ nguồn đã dừng để người dùng tiếp tục mount.",
        explanation: "Đề đã bỏ nhu cầu mount và ngừng hệ thống nguồn. Giữ gateway dài hạn tăng công việc vận hành mà không còn luồng truy cập hybrid cần phục vụ."
      },
      {
        text: "Chỉ thêm Lifecycle Transition trên bucket đích rồi đợi tệp tại chỗ tự chuyển.",
        explanation: "Lifecycle quản lý object đã có trong S3. Nó không tự đọc tệp từ hệ thống on-premises để đưa vào bucket."
      }
    ]
  },
  directconnect: {
    prompt: "Dự án cần thiết lập kết nối site-to-site nhanh qua Internet, lưu lượng vừa phải và doanh nghiệp chấp nhận độ trễ biến động. Chưa có đường chuyên dụng tại địa điểm này. Bạn bắt đầu bằng gì?",
    options: [
      {
        text: "Chờ thiết lập một đường Direct Connect mới trước khi cho phép kết nối.",
        explanation: "Đường chuyên dụng có ích khi đề yêu cầu đặc tính đó, nhưng việc chờ chuẩn bị đường vật lý không đáp ứng mục tiêu kết nối nhanh qua Internet hiện có."
      },
      {
        text: "Dùng AWS Client VPN và cài một VPN client trên từng máy chủ ở chi nhánh.",
        explanation: "Client VPN phục vụ truy cập từ từng thiết bị. Đề cần kết nối tập trung cả mạng chi nhánh với AWS, nên cần thiết kế site-to-site."
      },
      {
        text: "Dùng AWS Site-to-Site VPN từ thiết bị mạng của chi nhánh.",
        explanation: "Thiết lập AWS Site-to-Site VPN từ thiết bị tại chỗ đến AWS. Direct Connect phù hợp khi cần đường kết nối chuyên dụng. Giờ ưu tiên là tận dụng đường Internet hiện có và triển khai nhanh, nên thay đổi yêu cầu về đường truyền dẫn đến lựa chọn VPN.",
        correct: true
      }
    ]
  },
  vpn: {
    prompt: "Không còn kết nối cả văn phòng với VPC. Chỉ có nhân viên đi công tác cần mở kết nối riêng từ laptop vào ứng dụng nội bộ. Bạn đổi loại VPN nào?",
    options: [
      {
        text: "Dùng một Site-to-Site VPN duy nhất và coi mọi laptop ở ngoài văn phòng là thuộc mạng chi nhánh.",
        explanation: "Đường hầm site-to-site nối các mạng qua thiết bị mạng. Laptop ở ngoài chi nhánh không tự có mặt trên mạng đã kết nối hoặc nhận quyền theo danh tính cá nhân."
      },
      {
        text: "Dùng AWS Client VPN với xác thực người dùng và quyền phù hợp.",
        explanation: "Dùng AWS Client VPN với xác thực và quyền truy cập dành cho người dùng. Site-to-Site VPN trong bài gốc nối hai mạng qua thiết bị mạng tại chỗ. Với yêu cầu mới, điểm kết nối là laptop của từng người và chính sách phải áp được theo danh tính người dùng.",
        correct: true
      },
      {
        text: "Dùng Direct Connect riêng cho mỗi nhân viên đi công tác.",
        explanation: "Direct Connect cấp kết nối chuyên dụng từ địa điểm mạng. Nó không cung cấp VPN theo phiên cho laptop di động ở nhiều nơi."
      }
    ]
  },
  dms: {
    prompt: "Thay vì đưa Oracle lên một đích vẫn dùng Oracle, công ty muốn chuyển sang Aurora PostgreSQL và giữ đồng bộ dữ liệu đến gần thời điểm cắt chuyển. Bạn thêm bước nào?",
    options: [
      {
        text: "Chuyển đổi schema và mã phụ thuộc Oracle, rồi dùng DMS tải dữ liệu và sao chép thay đổi.",
        explanation: "Đánh giá và chuyển schema, kiểu dữ liệu, thủ tục hoặc mã SQL phụ thuộc Oracle trước, rồi dùng DMS để tải dữ liệu và sao chép thay đổi theo cấu hình được hỗ trợ. Bài gốc giữ nguyên engine. Khi engine đích thay đổi, chuyển bản ghi không đủ để ứng dụng chạy được vì cấu trúc và hành vi database có thể khác.",
        correct: true
      },
      {
        text: "Chỉ sao chép bản ghi bằng DMS rồi giữ nguyên thủ tục và SQL của Oracle.",
        explanation: "Chuyển bản ghi không bảo đảm thủ tục, kiểu dữ liệu hoặc SQL phụ thuộc Oracle chạy tương thích trên PostgreSQL."
      },
      {
        text: "Chỉ xuất một bản dump Oracle và dùng nó trực tiếp làm bản sao Aurora PostgreSQL.",
        explanation: "Bản dump Oracle không phải định dạng khôi phục trực tiếp của PostgreSQL và bản chụp một lần không giữ đồng bộ thay đổi đến lúc cắt chuyển."
      }
    ]
  },
  datasync: {
    prompt: "Dữ liệu lịch sử giờ đã nằm trong S3, cùng bucket đích. Chỉ cần đưa object ít dùng sang lớp lưu trữ rẻ hơn khi đủ tuổi. Bạn dùng cơ chế nào của S3?",
    options: [
      {
        text: "Dùng DataSync định kỳ sao chép object sang cùng bucket để làm chúng cũ dần.",
        explanation: "Object đã ở đúng bucket. Sao chép lại không phải cơ chế chuyển lớp theo tuổi và có thể tạo thêm dữ liệu hoặc phiên bản không cần thiết."
      },
      {
        text: "Cấu hình Expiration cho object ngay khi quá tuổi truy cập thường xuyên.",
        explanation: "Expiration xóa dữ liệu, trong khi giả thiết chỉ yêu cầu tiếp tục giữ object ở lớp lưu trữ rẻ hơn."
      },
      {
        text: "Dùng S3 Lifecycle Transition với điều kiện tuổi và phạm vi object phù hợp.",
        explanation: "Dùng S3 Lifecycle Transition cho các object đúng phạm vi. DataSync trong bài gốc chuyển dữ liệu giữa nguồn tại chỗ và AWS. Ở đây dữ liệu đã ở đúng bucket, nên chỉ cần đổi lớp lưu trữ theo quy tắc, không phải chạy một lần sao chép từ nguồn khác.",
        correct: true
      }
    ]
  },
  athena: {
    prompt: "Thay vì kiểm tra CSV một lần, công ty cần một kho dữ liệu SQL làm nguồn dùng chung cho nhiều dashboard, với mô hình dữ liệu và tải BI lặp lại. Bạn cân nhắc gì?",
    options: [
      {
        text: "Tiếp tục truy vấn từng CSV rời bằng Athena và không thiết kế mô hình dữ liệu dùng chung.",
        explanation: "Athena vẫn hữu ích cho SQL trên S3, nhưng chỉ truy vấn các CSV rời không đáp ứng mục tiêu mới về một kho dùng chung với mô hình thống nhất."
      },
      {
        text: "Cân nhắc Redshift, nạp dữ liệu đã chuẩn hóa vào kho phục vụ BI.",
        explanation: "Cân nhắc Amazon Redshift cho kho phân tích và đưa dữ liệu đã chuẩn hóa vào đó. Athena phù hợp cho việc truy vấn trực tiếp tệp S3 như câu gốc. Khi mục tiêu là duy trì một kho dữ liệu có mô hình chung và phục vụ nhiều truy vấn BI lặp lại, đánh giá Redshift theo nhu cầu về hiệu năng và chi phí của tải thực tế.",
        correct: true
      },
      {
        text: "Chạy Glue để xuất Parquet và coi việc tạo tệp là đủ cho toàn bộ tầng phục vụ BI.",
        explanation: "Chuyển định dạng giúp chuẩn hóa hoặc giảm dữ liệu quét. Nó chỉ là bước chuẩn bị và không tự tạo kho SQL mà báo cáo cần."
      }
    ]
  },
  glue: {
    prompt: "Đội phân tích bỏ yêu cầu tạo tệp Parquet. Họ chỉ muốn chạy một truy vấn SQL kiểm tra vài dòng trong CSV đang nằm trên S3. Bạn bắt đầu bằng gì?",
    options: [
      {
        text: "Dùng Athena để chạy SQL trực tiếp trên tệp CSV trong S3.",
        explanation: "Dùng Athena truy vấn dữ liệu tại S3. Glue ETL trong bài gốc cần thiết vì phải biến đổi và ghi tệp mới. Khi đầu ra chỉ là kết quả kiểm tra bằng SQL, tạo rồi chạy ETL sẽ thêm một bước xử lý và bộ tệp mà đề không yêu cầu.",
        correct: true
      },
      {
        text: "Chạy lại Glue ETL để chuyển toàn bộ CSV sang Parquet trước mỗi lần kiểm tra.",
        explanation: "Chuyển định dạng có thể hữu ích nếu phải xử lý nhiều lần, nhưng một phép kiểm tra trực tiếp không cần tạo bộ tệp đầu ra mới."
      },
      {
        text: "Nạp tệp vào một kho Redshift riêng chỉ để thực hiện truy vấn kiểm tra này.",
        explanation: "Một kho SQL riêng có thể truy vấn được, nhưng cần thêm bước chuẩn bị và nạp dữ liệu cho một tệp đã có sẵn trong S3."
      }
    ]
  },
  redshift: {
    prompt: "Nhóm BI không còn duy trì dashboard. Họ chỉ cần kiểm tra một tệp xuất trong S3 mỗi tháng, chưa cần nạp dữ liệu vào kho phân tích. Bạn chọn cách nào?",
    options: [
      {
        text: "Tạo kho Redshift mới và nạp lại tệp mỗi tháng chỉ để chạy phép kiểm tra.",
        explanation: "Cách này tạo thêm việc nạp và quản lý kho, trong khi bài mới không có dashboard hay nhiều truy vấn BI cần kho dùng chung."
      },
      {
        text: "Chạy EMR để phân tích mỗi tệp xuất mặc dù đề chỉ cần một câu SQL đơn giản.",
        explanation: "Một môi trường xử lý dữ liệu lớn thêm phần cấu hình khó cần thiết cho một phép truy vấn thưa trên tệp S3."
      },
      {
        text: "Dùng Athena chạy SQL trực tiếp trên tệp S3 mỗi khi cần kiểm tra.",
        explanation: "Dùng Athena truy vấn trực tiếp tệp S3. Redshift trong bài gốc có vai trò phục vụ một kho SQL cho BI. Với truy vấn thưa và dữ liệu đã nằm sẵn trong S3, đọc tại chỗ loại bỏ bước nạp và quản lý một kho riêng cho tác vụ này.",
        correct: true
      }
    ]
  },
  emr: {
    prompt: "Pipeline không còn phải chạy framework Spark tùy biến. Mục tiêu chỉ là chuyển các tệp CSV mới trong S3 sang Parquet, với ít công việc quản lý cụm. Bạn chuyển sang gì?",
    options: [
      {
        text: "Tiếp tục duy trì một cụm EMR tùy biến chỉ để đổi định dạng tệp.",
        explanation: "EMR có thể chạy việc này, nhưng quản lý cụm riêng đi ngược yêu cầu vận hành nhẹ khi pipeline không còn phụ thuộc framework tùy biến."
      },
      {
        text: "Dùng Glue ETL theo sự kiện để chuyển CSV thành Parquet.",
        explanation: "Dùng AWS Glue ETL theo sự kiện để chuyển định dạng và ghi kết quả về S3. EMR trong bài gốc phù hợp vì cần chạy framework xử lý dữ liệu lớn trong kiến trúc đã chọn. Khi yêu cầu chỉ còn một phép ETL chuẩn và ưu tiên giảm quản lý cụm, Glue nhận trực tiếp phần biến đổi.",
        correct: true
      },
      {
        text: "Chỉ thêm quy tắc S3 Lifecycle để chuyển các tệp sang Parquet.",
        explanation: "Lifecycle chuyển lớp lưu trữ hoặc đặt thời điểm hết hạn. Nó không thay đổi nội dung hoặc định dạng tệp."
      }
    ]
  },
  opensearch: {
    prompt: "Nhóm bỏ tìm kiếm toàn văn transcript. Họ chỉ cần tổng hợp số lượng và điểm trung bình theo tháng bằng SQL trên dữ liệu có cấu trúc đã nằm trong S3. Bạn chọn cách truy vấn nào?",
    options: [
      {
        text: "Dùng Athena tổng hợp dữ liệu có cấu trúc đã nằm ở S3 bằng SQL.",
        explanation: "Dùng Athena truy vấn và tổng hợp trực tiếp dữ liệu S3, chọn cách phân vùng phù hợp nếu khối lượng tăng. OpenSearch trong bài gốc lập chỉ mục để tìm kiếm transcript. Bài mới chỉ cần đọc bảng và tính tổng hợp SQL, nên việc duy trì chỉ mục tìm kiếm không phục vụ yêu cầu quyết định.",
        correct: true
      },
      {
        text: "Đưa dữ liệu vào OpenSearch rồi giữ một chỉ mục chỉ để tính tổng theo tháng.",
        explanation: "OpenSearch có thể tổng hợp dữ liệu đã lập chỉ mục, nhưng bài mới bỏ truy vấn tìm kiếm và đã có dữ liệu dạng bảng trong S3. Duy trì chỉ mục sẽ thêm một bước nạp và lưu trữ."
      },
      {
        text: "Dùng Amazon Comprehend tính điểm trung bình trên các cột có sẵn.",
        explanation: "Comprehend dùng để phân tích văn bản. Bài mới cần tổng hợp các giá trị cấu trúc theo thời gian và có thể làm bằng SQL."
      }
    ]
  },
  stepfunctions: {
    prompt: "Quy trình bỏ các bước phụ thuộc nhau. Mỗi đơn chỉ tạo một việc độc lập, worker có thể lấy sau khi rảnh và không cần theo dõi trạng thái qua nhiều bước. Bạn dùng gì?",
    options: [
      {
        text: "Tạo một state machine nhiều nhánh như quy trình xử lý đơn cũ.",
        explanation: "State machine có ích khi có các bước phụ thuộc và nhánh xử lý. Một việc độc lập cho một worker không còn phần điều phối đó."
      },
      {
        text: "Dùng SNS gửi trực tiếp mỗi đơn cho tất cả worker.",
        explanation: "Fan-out phát nhiều bản của cùng sự kiện. Yêu cầu mới là các worker chia việc và chủ động lấy khi rảnh."
      },
      {
        text: "Đặt SQS giữa nguồn tạo đơn và nhóm worker.",
        explanation: "Dùng SQS để đệm việc cho worker. Step Functions trong bài gốc cần thiết để quản lý thứ tự, retry từng bước và chuyển nhánh khi lỗi. Khi mỗi message chỉ còn một việc độc lập, hàng đợi đáp ứng yêu cầu tách tốc độ tạo việc khỏi tốc độ xử lý.",
        correct: true
      }
    ]
  },
  cognito: {
    prompt: "Ứng dụng nay phục vụ khách hàng bên ngoài, cần tự đăng ký, đăng nhập và phát token cho ứng dụng. Người dùng không nằm trong Active Directory. Bạn thay luồng SAML nội bộ bằng gì?",
    options: [
      {
        text: "Giữ danh bạ AD doanh nghiệp và bắt mọi khách hàng dùng tài khoản trong đó.",
        explanation: "Bài mới cần tài khoản ứng dụng do khách tự đăng ký, trong khi khách không có danh tính trong AD theo giả thiết."
      },
      {
        text: "Dùng Cognito user pool quản lý đăng ký, đăng nhập và token của ứng dụng.",
        explanation: "Dùng Amazon Cognito user pool cho luồng đăng ký, xác thực và phát token của ứng dụng. Bài gốc dựa vào danh tính nhân viên đã tồn tại trong AD. Yêu cầu mới cần quản lý vòng đời tài khoản người dùng ứng dụng, nên luồng federation nội bộ không có nguồn danh tính phù hợp.",
        correct: true
      },
      {
        text: "Chỉ dùng Cognito identity pool mà không có nguồn xác thực.",
        explanation: "Identity pool cấp thông tin xác thực AWS theo cơ chế danh tính đã cấu hình. Riêng nó không cung cấp đầy đủ thư mục tài khoản, đăng ký và đăng nhập như user pool."
      }
    ]
  },
  cloudformation: {
    prompt: "Không còn cần đợi phần mềm cài xong bên trong máy. Điều kiện duy nhất là CloudFormation phải tạo tài nguyên mạng A trước một tài nguyên B chưa có tham chiếu trực tiếp đến A. Bạn dùng cơ chế nào?",
    options: [
      {
        text: "Dùng DependsOn để CloudFormation tạo A trước rồi mới tạo B.",
        explanation: "Khai báo DependsOn cho B để yêu cầu CloudFormation tạo A trước. CreationPolicy trong bài gốc chờ một tín hiệu phản ánh ứng dụng đã sẵn sàng. Ở đây chỉ có quan hệ thứ tự giữa hai tài nguyên của stack, nên cần phụ thuộc khai báo thay vì một tín hiệu từ bên trong EC2.",
        correct: true
      },
      {
        text: "Dùng CreationPolicy và chờ cfn-signal từ trong B.",
        explanation: "Tín hiệu từ B không bảo đảm A được tạo trước khi B bắt đầu khởi tạo. Hơn nữa, đề không còn điều kiện ứng dụng bên trong máy phải báo sẵn sàng."
      },
      {
        text: "Chỉ sắp A ở trên B trong văn bản template.",
        explanation: "Thứ tự văn bản không bảo đảm CloudFormation tạo tài nguyên theo thứ tự đó. Cần một quan hệ phụ thuộc rõ ràng khi không có tham chiếu ngầm."
      }
    ]
  },
  elasticbeanstalk: {
    prompt: "Ứng dụng được viết lại thành hàm nhỏ chạy khi có sự kiện, không cần web server thường trực và phần xử lý hoàn tất nhanh. Bạn chọn cách chạy ứng dụng nào?",
    options: [
      {
        text: "Giữ Elastic Beanstalk environment với web server hoạt động liên tục để chờ từng sự kiện.",
        explanation: "Cách này vẫn cần vận hành môi trường web thường trực dù ứng dụng mới là hàm ngắn chỉ chạy khi có sự kiện."
      },
      {
        text: "Đưa hàm vào EC2 Auto Scaling group tối thiểu một máy để đọc sự kiện.",
        explanation: "Máy chạy thường trực có thể đọc sự kiện, nhưng không tận dụng mô hình tính toán theo lần gọi mà giả thiết mới cho phép."
      },
      {
        text: "Triển khai bằng Lambda với nguồn sự kiện phù hợp.",
        explanation: "Dùng AWS Lambda với nguồn sự kiện phù hợp. Elastic Beanstalk trong bài gốc phục vụ việc đưa ứng dụng web hiện có lên môi trường chạy liên tục. Bài mới chỉ yêu cầu chạy mã khi sự kiện đến, nên mô hình gọi hàm theo sự kiện loại bỏ nhu cầu duy trì môi trường web đó.",
        correct: true
      }
    ]
  },
  globalaccelerator: {
    prompt: "Đối tác bỏ yêu cầu danh sách IP cố định. Bài toán mới là phân phối ảnh và video cache được cho người dùng toàn cầu, đồng thời giảm số lượt tải từ origin. Bạn chọn gì?",
    options: [
      {
        text: "Giữ Global Accelerator và kỳ vọng accelerator tự cache ảnh, video.",
        explanation: "Global Accelerator điều hướng lưu lượng tới endpoint. Nó không cache bản sao nội dung ở edge để giảm lượng đọc từ origin."
      },
      {
        text: "Dùng CloudFront và đặt cache cho ảnh, video theo yêu cầu cập nhật.",
        explanation: "Dùng CloudFront và cấu hình cache phù hợp với nội dung. Global Accelerator trong bài gốc cung cấp điểm vào với IP ổn định và chọn endpoint. Nút thắt mới là origin phải lặp lại việc phục vụ cùng nội dung, nên cần lớp cache phân phối nội dung ở edge.",
        correct: true
      },
      {
        text: "Chia tải origin bằng Route 53 Weighted Routing mà không có cache.",
        explanation: "Chia tải có thể phân tán công việc giữa nhiều origin, nhưng vẫn gửi lượt yêu cầu về origin. Mục tiêu mới là tái sử dụng nội dung ở edge."
      }
    ]
  },
  systemsmanager: {
    prompt: "Ban đầu hệ thống chỉ lưu cấu hình dạng SecureString. Nay mật khẩu RDS phải được tự đổi định kỳ và ứng dụng cần đọc phiên bản mới. Bạn giữ mật khẩu ở đâu?",
    options: [
      {
        text: "Đưa mật khẩu sang Secrets Manager có rotation, giữ cấu hình khác trong Parameter Store.",
        explanation: "Chuyển phần mật khẩu sang Secrets Manager và dùng rotation phù hợp, tiếp tục giữ cấu hình thông thường trong Parameter Store. Yêu cầu mới bao gồm đổi mật khẩu ở RDS và cung cấp giá trị hiện hành. Lưu tham số mã hóa chỉ giải quyết việc cất giữ và truy xuất giá trị.",
        correct: true
      },
      {
        text: "Giữ SecureString và chỉ thay khóa KMS dùng để mã hóa nó mỗi tháng.",
        explanation: "Thay khóa mã hóa bản lưu không cập nhật mật khẩu RDS và không cấp một mật khẩu mới cho ứng dụng."
      },
      {
        text: "Đặt ngày hết hạn cho SecureString mà không cấu hình bước đổi mật khẩu RDS.",
        explanation: "Hết hạn tham số có thể khiến ứng dụng mất giá trị đang dùng. Nó không tạo và đồng bộ mật khẩu thay thế giữa RDS và ứng dụng."
      }
    ]
  },
  cost: {
    prompt: "Chi phí đã được phân bổ theo phòng ban. Điều nhóm tài chính cần bây giờ là nhận cảnh báo trước khi chi tiêu của một nhóm vượt mức đã duyệt. Bạn thêm gì?",
    options: [
      {
        text: "Thêm một cost allocation tag khác rồi chờ báo cáo cuối tháng.",
        explanation: "Thẻ giúp nhóm chi phí, nhưng không tự đối chiếu với hạn mức hoặc gửi thông báo trước khi vượt ngưỡng."
      },
      {
        text: "Mua Savings Plan và coi ưu đãi giá là cảnh báo ngân sách.",
        explanation: "Savings Plan có thể giảm giá cho mức sử dụng phù hợp. Nó không thiết lập ngưỡng chi tiêu hay gửi cảnh báo khi một nhóm gần vượt mức."
      },
      {
        text: "Tạo AWS Budget theo phạm vi cần theo dõi và đặt cảnh báo theo ngưỡng chi tiêu.",
        explanation: "Tạo AWS Budget theo phạm vi chi phí cần theo dõi và đặt cảnh báo theo ngưỡng chi tiêu thực tế hoặc dự báo phù hợp. Thẻ phân bổ trong bài gốc giúp gom chi phí đúng nhóm. Yêu cầu mới cần so sánh chi phí với ngân sách và chủ động gửi cảnh báo, nên cần lớp theo dõi ngân sách trên dữ liệu đã phân loại.",
        correct: true
      }
    ]
  }
};
